// ピン番号定義
#define BTN_FADE_PIN 2
#define BTN_STROBE_PIN 3

#define LED1_RED_PIN 9
#define LED1_GREEN_PIN 10
#define LED1_BLUE_PIN 11

#define LED2_RED_PIN 5
#define LED2_GREEN_PIN 6
#define LED2_BLUE_PIN 7

// 設定値・定数
const int NUM_LEDS = 2;
const bool IS_COMMON_ANODE = false;
const unsigned long SERIAL_BAUD_RATE = 9600;
const unsigned long STROBE_DURATION_MS = 5000;
const unsigned long DEBOUNCE_DELAY_MS = 30;
const unsigned long STROBE_STEP_DELAY_MS = 35;
const unsigned long FADE_STEP_DELAY_MS = 15;
const int FADE_STEP_VALUE = 4;
const int RAINBOW_HUE_STEP = 28;

const int RED_PINS[NUM_LEDS] = {LED1_RED_PIN, LED2_RED_PIN};
const int GREEN_PINS[NUM_LEDS] = {LED1_GREEN_PIN, LED2_GREEN_PIN};
const int BLUE_PINS[NUM_LEDS] = {LED1_BLUE_PIN, LED2_BLUE_PIN};

// シリアル通信でのコマンド
const char* INPUT_COMMAND = "READY";
const char* OUTPUT_COMMAND = "PUSHED";

// 状態管理
bool isWaitingForConfirmation = false;
bool isStrobing = false;
bool isStrobeBlinkOff = false;

unsigned long strobeStartMs = 0;
unsigned long lastLedStepMs = 0;
int fadeBrightness = 0;
int fadeDirection = 1;
int rainbowHue = 0;

struct ButtonState {
  int previousLevel = HIGH;
  unsigned long lastPressMs = 0UL - DEBOUNCE_DELAY_MS;
};

void writeSingleRgb(int ledIndex, int red, int green, int blue) {
  if (IS_COMMON_ANODE) {
    red = 255 - red;
    green = 255 - green;
    blue = 255 - blue;
  }
  analogWrite(RED_PINS[ledIndex], red);
  analogWrite(GREEN_PINS[ledIndex], green);
  analogWrite(BLUE_PINS[ledIndex], blue);
}

void setAllRgb(int red, int green, int blue) {
  for (int i = 0; i < NUM_LEDS; i++) {
    writeSingleRgb(i, red, green, blue);
  }
}

void setRainbowRgb(int hue) {
  hue = hue % 256;
  int region = hue / 43;
  int remainder = (hue % 43) * 6;

  int red = 0;
  int green = 0;
  int blue = 0;

  if (region == 0) {
    red = 255;
    green = remainder;
    blue = 0;
  } else if (region == 1) {
    red = 255 - remainder;
    green = 255;
    blue = 0;
  } else if (region == 2) {
    red = 0;
    green = 255;
    blue = remainder;
  } else if (region == 3) {
    red = 0;
    green = 255 - remainder;
    blue = 255;
  } else if (region == 4) {
    red = remainder;
    green = 0;
    blue = 255;
  } else {
    red = 255;
    green = 0;
    blue = 255 - remainder;
  }

  setAllRgb(constrain(red, 0, 255), constrain(green, 0, 255), constrain(blue, 0, 255));
}

bool hasButtonPressedOnce(int pin, ButtonState &button, unsigned long nowMs) {
  int level = digitalRead(pin);
  bool isPressed = button.previousLevel == HIGH && level == LOW;
  button.previousLevel = level;

  if (!isPressed || nowMs - button.lastPressMs < DEBOUNCE_DELAY_MS) {
    return false;
  }
  button.lastPressMs = nowMs;
  return true;
}

void startFadeMode() {
  isWaitingForConfirmation = true;
  fadeBrightness = 0;
  fadeDirection = 1;
  Serial.println("Ready to Commit: ON(serial)");
}

void handleSerialInput() {
  while (Serial.available() > 0) {
    String line = Serial.readStringUntil('\n');
    line.trim();
    if (line.length() == 0) {
      continue;
    }
    if (line == INPUT_COMMAND) {
      startFadeMode();
    }
  }
}

void setup() {
  Serial.begin(SERIAL_BAUD_RATE);
  pinMode(BTN_FADE_PIN, INPUT_PULLUP);
  pinMode(BTN_STROBE_PIN, INPUT_PULLUP);

  for (int i = 0; i < NUM_LEDS; i++) {
    pinMode(RED_PINS[i], OUTPUT);
    pinMode(GREEN_PINS[i], OUTPUT);
    pinMode(BLUE_PINS[i], OUTPUT);
  }

  setAllRgb(0, 0, 0);
}

void loop() {
  static ButtonState fadeButton;
  static ButtonState strobeButton;

  handleSerialInput();
  unsigned long nowMs = millis();

  if (hasButtonPressedOnce(BTN_FADE_PIN, fadeButton, nowMs) && !isStrobing) {
    isWaitingForConfirmation = !isWaitingForConfirmation;
    fadeBrightness = 0;
    fadeDirection = 1;
    if (!isWaitingForConfirmation) {
      setAllRgb(0, 0, 0);
    }
    Serial.println(isWaitingForConfirmation ? "Ready to Commit: ON(button)" : "Ready to Commit: OFF(button)");
  }

  if (hasButtonPressedOnce(BTN_STROBE_PIN, strobeButton, nowMs) && isWaitingForConfirmation) {
    // 押下を通知してから LED の演出を始める。
    Serial.println(OUTPUT_COMMAND);
    isWaitingForConfirmation = false;
    isStrobing = true;
    strobeStartMs = nowMs;
    lastLedStepMs = nowMs;
    rainbowHue = RAINBOW_HUE_STEP;
    isStrobeBlinkOff = false;
    setRainbowRgb(0);
  }

  if (isStrobing) {
    if (nowMs - strobeStartMs >= STROBE_DURATION_MS) {
      isStrobing = false;
      setAllRgb(0, 0, 0);
      Serial.println("Finished");
    } else {
      if (nowMs - lastLedStepMs >= STROBE_STEP_DELAY_MS) {
        lastLedStepMs = nowMs;
        isStrobeBlinkOff = !isStrobeBlinkOff;
        if (isStrobeBlinkOff) {
          setAllRgb(0, 0, 0);
        } else {
          setRainbowRgb(rainbowHue);
          rainbowHue = (rainbowHue + RAINBOW_HUE_STEP) % 256;
        }
      }
      return;
    }
  }

  if (isWaitingForConfirmation && nowMs - lastLedStepMs >= FADE_STEP_DELAY_MS) {
    lastLedStepMs = nowMs;
    fadeBrightness += fadeDirection * FADE_STEP_VALUE;
    if (fadeBrightness >= 255) {
      fadeBrightness = 255;
      fadeDirection = -1;
    } else if (fadeBrightness <= 0) {
      fadeBrightness = 0;
      fadeDirection = 1;
    }
    setAllRgb(fadeBrightness, fadeBrightness / 3, 0);
  }
}
