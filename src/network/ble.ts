import { BleManager as BleManagerPlx, Device, Characteristic } from 'react-native-ble-plx';
import { Platform } from 'react-native';

const SERVICE_UUID = '12345678-1234-1234-1234-123456789abc';
const TX_UUID = '12345678-1234-1234-1234-123456789abd';
const RX_UUID = '12345678-1234-1234-1234-123456789abe';

const CHUNK_SIZE = 180;
const CHUNK_END = '\n__END__\n';

function encode(data: string): string {
  if (Platform.OS === 'web') return btoa(data);
  return btoa(unescape(encodeURIComponent(data)));
}

function decode(data: string): string {
  if (Platform.OS === 'web') return atob(data);
  return decodeURIComponent(escape(atob(data)));
}

export class BleCentral {
  private manager: BleManagerPlx;
  private device: Device | null = null;
  private onDataCb: ((data: string) => void) | null = null;
  private buffer = '';

  constructor() {
    this.manager = new BleManagerPlx();
  }

  async scan(onFound: (deviceId: string, name: string | null) => void): Promise<void> {
    this.manager.startDeviceScan([SERVICE_UUID], null, (error, device) => {
      if (error || !device) return;
      onFound(device.id, device.localName ?? device.name);
    });
  }

  stopScan(): void {
    this.manager.stopDeviceScan();
  }

  async connect(deviceId: string): Promise<void> {
    const device = await this.manager.connectToDevice(deviceId);
    await device.discoverAllServicesAndCharacteristics();
    this.device = device;

    device.monitorCharacteristicForService(SERVICE_UUID, TX_UUID, (error, char) => {
      if (error || !char?.value) return;
      const chunk = decode(char.value);
      this.buffer += chunk;
      if (this.buffer.includes(CHUNK_END)) {
        const message = this.buffer.replace(CHUNK_END, '');
        this.buffer = '';
        this.onDataCb?.(message);
      }
    });
  }

  async send(data: string): Promise<void> {
    if (!this.device) return;
    const payload = data + CHUNK_END;
    for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
      const chunk = payload.slice(i, i + CHUNK_SIZE);
      await this.device.writeCharacteristicWithResponseForService(
        SERVICE_UUID, RX_UUID, encode(chunk)
      );
    }
  }

  onData(cb: (data: string) => void): void {
    this.onDataCb = cb;
  }

  async disconnect(): Promise<void> {
    if (this.device) {
      await this.manager.cancelDeviceConnection(this.device.id);
      this.device = null;
    }
  }

  destroy(): void {
    this.manager.destroy();
  }
}

export class BlePeripheral {
  private onDataCb: ((data: string) => void) | null = null;
  private buffer = '';
  private peripheral: typeof import('react-native-ble-peripheral') | null = null;

  async startAdvertising(roomCode: string): Promise<void> {
    const BlePeripheralModule = await import('react-native-ble-peripheral');
    this.peripheral = BlePeripheralModule;

    await BlePeripheralModule.addService(SERVICE_UUID, true);
    await BlePeripheralModule.addCharacteristic(SERVICE_UUID, TX_UUID, 16 | 1, 1);
    await BlePeripheralModule.addCharacteristic(SERVICE_UUID, RX_UUID, 8 | 4, 2);

    await BlePeripheralModule.start(`SD-${roomCode}`);

    BlePeripheralModule.onCharacteristicWriteRequest?.((data: { value: string }) => {
      const chunk = decode(data.value);
      this.buffer += chunk;
      if (this.buffer.includes(CHUNK_END)) {
        const message = this.buffer.replace(CHUNK_END, '');
        this.buffer = '';
        this.onDataCb?.(message);
      }
    });
  }

  async send(data: string): Promise<void> {
    if (!this.peripheral) return;
    const payload = data + CHUNK_END;
    for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
      const chunk = payload.slice(i, i + CHUNK_SIZE);
      await this.peripheral.notify(SERVICE_UUID, TX_UUID, encode(chunk));
    }
  }

  onData(cb: (data: string) => void): void {
    this.onDataCb = cb;
  }

  async stopAdvertising(): Promise<void> {
    if (this.peripheral) {
      await this.peripheral.stop();
      this.peripheral = null;
    }
  }
}

export { SERVICE_UUID, TX_UUID, RX_UUID };
