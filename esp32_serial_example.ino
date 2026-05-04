const int BUTTON_NOTEPAD = 18;
const int BUTTON_STEAM = 19;
const int BUTTON_LOCK = 21;

int lastNotepad = HIGH;
int lastSteam = HIGH;
int lastLock = HIGH;

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_NOTEPAD, INPUT_PULLUP);
  pinMode(BUTTON_STEAM, INPUT_PULLUP);
  pinMode(BUTTON_LOCK, INPUT_PULLUP);
}

void loop() {
  int notepad = digitalRead(BUTTON_NOTEPAD);
  int steam = digitalRead(BUTTON_STEAM);
  int lock = digitalRead(BUTTON_LOCK);

  if (lastNotepad == HIGH && notepad == LOW) {
    Serial.println("launch:notepad");
  }

  if (lastSteam == HIGH && steam == LOW) {
    Serial.println("launch:steam");
  }

  if (lastLock == HIGH && lock == LOW) {
    Serial.println("action:lock");
  }

  lastNotepad = notepad;
  lastSteam = steam;
  lastLock = lock;
  delay(30);
}
