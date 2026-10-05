# LuLearn 🐱🎓

**Learn English step by step, with Lu the cat.** It's one app for everyone: little kids, young learners and adults.

| | Little Kids (4–8) 🧸 | Young Learners (9–15) 🎒 | Adults (16+) 💼 |
|---|---|---|---|
| Units | ABC, Colors, Numbers, Animals, Food, Family, Body, Toys | Greetings, School, Hobbies, Daily Routine, Feelings, Weather, Clothes, Town | Greetings, Daily Conversation, Restaurants, Travel, Shopping, Work, Health, Time |
| Style | Pictures and sound, no reading needed, answers are checked as soon as you tap, slower voice | Pictures, words, grammar | Translation, typing, dictation, real-life phrases |

## Features

- **Lessons**: 8 units for each age group (23 different units), 280 words and 135 phrases, all spoken aloud.
- **Exercises**: new-word cards, *Tap what you hear*, *What is this?*, *Yes or no*, *What does it mean?*, letter quiz, spelling with letter tiles, typing what you hear, matching pairs, building a sentence, filling in the blank, and **listen & repeat with speech recognition**.
- **Tests**: every unit ends with a Unit Test. Passing it (70%, or 60% for kids) unlocks the next unit. You can also take a **Quick Quiz** at any time.
- **Quests**: 3 new daily quests every day, a bonus chest, a daily goal ring and *Adventure Quests*.
- **Achievements**: 17 badges, such as *First Step*, *3 Day Streak*, *Speaking Pro*, *Word Wizard* and *Test Ace*.
- **Practice**: a vocabulary list with search, filters and saved words; flashcards; a 60‑second **Word Rush** game; **Review Mistakes**; and **speaking practice conversations** with Lu (café, airport, school, shopping, job interview…).
- **Rewards**: XP, coins, streaks and levels. Spend your coins in **Lu's Wardrobe** on a crown, a party hat, sunglasses, headphones and more.
- **Translations**: Hebrew, Arabic, Russian or Spanish, or English only.
- **Offline**: the app works without internet. Speech recognition uses the phone's Google voice input. Progress is saved on the device.

## Download

- `release/LuLearn-1.0.0.apk`: install it directly on an Android phone (Android 7.0+). You may need to allow *Install unknown apps*.
- `release/LuLearn-1.0.0.aab`: upload this Android App Bundle to the Google Play Console.

The release files are signed with the LuLearn upload key. **The key itself is not in this repository.** Keep your `lulearn-upload.jks` file and its password safe, because you need the same key for every future update on Google Play.

## Project layout

```
app/src/main/assets/www/   the app itself (HTML/CSS/JS): lessons, quests, games
  js/data.js               all course content and translations
  js/lesson.js             the exercise and test engine
  js/app.js                screens and navigation
  js/store.js              progress, XP, streaks, quests, achievements
  js/mascot.js             Lu the cat (SVG)
  js/speech.js             voice, speech recognition and sound effects
app/src/main/java/...      Android wrapper (WebView + native text-to-speech + speech recognition)
tools/build-without-sdk.sh builds the .aab and .apk without installing the Android SDK
```

You can also open `app/src/main/assets/www/index.html` in Chrome to try the app on a computer.

## Building

**Android Studio / Gradle** (needs the Android SDK):

```bash
./gradlew assembleRelease bundleRelease
```

**Without the Android SDK** (needs only Java 17+, curl, zip and unzip):

```bash
./tools/build-without-sdk.sh   # writes build/manual/LuLearn.aab and LuLearn.apk
```

For signed release builds, create a `keystore.properties` file (it's ignored by git):

```
storeFile=lulearn-upload.jks
storePassword=YOUR_PASSWORD
keyAlias=lulearn
keyPassword=YOUR_PASSWORD
```

GitHub Actions (`.github/workflows/android.yml`) builds the debug APK, the release APK and the App Bundle on every push.
