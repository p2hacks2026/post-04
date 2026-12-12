/** 接続先。未指定ならシリアル通信を開始しない。 */
export const SERIAL_PORT_PATH = process.env.DGIT_SERIAL_PORT;

/** Arduino の Serial.begin(9600) と同じ速度にする。 */
export const SERIAL_BAUD_RATE = 9600;
