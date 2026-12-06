// dgit 物理 Push ボタン
//
// 配線（Arduino Uno 想定）
//   ボタン : D2 と GND の間（内部プルアップを使うので抵抗は不要）
//   LED    : D13（基板上の LED をそのまま使う）
//
// PC との通信（115200bps, 改行区切り）
//   Arduino → PC : "ON"    ボタンが押された
//   PC → Arduino : "BUSY"  push 中     → LED 点灯
//                  "OK"    push 成功   → 速く 5 回点滅
//                  "ERR"   push 失敗   → ゆっくり 2 回点滅

const int BUTTON_PIN = 2;
const int LED_PIN = 13;
const unsigned long DEBOUNCE_MS = 50;

int lastReading = HIGH;
int stableState = HIGH;
unsigned long lastChange = 0;
String rx;

void blink(int times, int ms) {
  for (int i = 0; i < times; i++) {
    digitalWrite(LED_PIN, HIGH); delay(ms);
    digitalWrite(LED_PIN, LOW);  delay(ms);
  }
}

void handleLine(const String& line) {
  if (line == "BUSY") digitalWrite(LED_PIN, HIGH);
  else if (line == "OK") blink(5, 80);
  else if (line == "ERR") blink(2, 400);
}

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  blink(2, 100);  // 起動の合図
}

void loop() {
  // チャタリング対策をして、押した瞬間だけ "ON" を送る
  int reading = digitalRead(BUTTON_PIN);
  if (reading != lastReading) lastChange = millis();
  if (millis() - lastChange > DEBOUNCE_MS && reading != stableState) {
    stableState = reading;
    if (stableState == LOW) Serial.println("ON");
  }
  lastReading = reading;

  // PC からの返事
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') { rx.trim(); handleLine(rx); rx = ""; }
    else if (rx.length() < 16) rx += c;
  }
}
