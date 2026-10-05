/* LuLearn course content.
 * Word line:   english | emoji | part of speech | hebrew | arabic | russian | spanish
 * Phrase line: english (a [word] in brackets is the fill-in-the-blank answer) | wrong options for the blank | hebrew | arabic | russian | spanish | emoji
 */
'use strict';

const LANGS = {
  he: { name: 'עברית', label: 'Hebrew', flag: '🇮🇱' },
  ar: { name: 'العربية', label: 'Arabic', flag: '🌙' },
  ru: { name: 'Русский', label: 'Russian', flag: '🪆' },
  es: { name: 'Español', label: 'Spanish', flag: '🇪🇸' },
  none: { name: 'English only', label: 'No translation', flag: '🇬🇧' }
};

const AGES = {
  kids: { name: 'Little Kids', ages: 'Ages 4–8', icon: '🧸', color: '#FF9F1C', desc: 'Pictures, sounds and games' },
  teens: { name: 'Young Learners', ages: 'Ages 9–15', icon: '🎒', color: '#2DBE60', desc: 'School, hobbies and friends' },
  adults: { name: 'Adults', ages: 'Ages 16+', icon: '💼', color: '#1E7BF2', desc: 'Travel, work and real life' }
};

const RAW_UNITS = {
  abc: {
    title: 'ABC Letters', sub: 'Learn the alphabet', icon: '🔤', abc: true,
    words: `
apple|🍎|n|תפוח|تفاحة|яблоко|manzana
ball|🏐|n|כדור|كرة|мяч|pelota
cat|🐱|n|חתול|قطة|кошка|gato
dog|🐶|n|כלב|كلب|собака|perro
egg|🥚|n|ביצה|بيضة|яйцо|huevo
fish|🐟|n|דג|سمكة|рыба|pez
goat|🐐|n|עז|ماعز|коза|cabra
hat|👒|n|כובע|قبعة|шляпа|sombrero
ice cream|🍦|n|גלידה|آيس كريم|мороженое|helado
juice|🧃|n|מיץ|عصير|сок|jugo
kite|🪁|n|עפיפון|طائرة ورقية|воздушный змей|cometa
lion|🦁|n|אריה|أسد|лев|león
moon|🌙|n|ירח|قمر|луна|luna
night|🌃|n|לילה|ليل|ночь|noche
owl|🦉|n|ינשוף|بومة|сова|búho
penguin|🐧|n|פינגווין|بطريق|пингвин|pingüino
queen|👸|n|מלכה|ملكة|королева|reina
rabbit|🐰|n|ארנב|أرنب|кролик|conejo
sun|☀️|n|שמש|شمس|солнце|sol
tree|🌳|n|עץ|شجرة|дерево|árbol
umbrella|☂️|n|מטרייה|مظلة|зонт|paraguas
van|🚐|n|טנדר|شاحنة صغيرة|фургон|furgoneta
watch|⌚|n|שעון יד|ساعة يد|часы|reloj
xylophone|🎶|n|קסילופון|إكسيليفون|ксилофон|xilófono
yo-yo|🪀|n|יו-יו|يويو|йо-йо|yoyó
zebra|🦓|n|זברה|حمار وحشي|зебра|cebra`,
    phrases: ``
  },
  colors: {
    title: 'Colors', sub: 'Red, blue, green…', icon: '🎨',
    words: `
red|🔴|adj|אדום|أحمر|красный|rojo
blue|🔵|adj|כחול|أزرق|синий|azul
green|🟢|adj|ירוק|أخضر|зелёный|verde
yellow|🟡|adj|צהוב|أصفر|жёлтый|amarillo
orange|🟠|adj|כתום|برتقالي|оранжевый|naranja
purple|🟣|adj|סגול|بنفسجي|фиолетовый|morado
pink|🎀|adj|ורוד|وردي|розовый|rosa
black|⚫|adj|שחור|أسود|чёрный|negro
white|⚪|adj|לבן|أبيض|белый|blanco
brown|🟤|adj|חום|بني|коричневый|marrón`,
    phrases: `
The sky is [blue].|red,pink,black|השמיים כחולים.|السماء زرقاء.|Небо голубое.|El cielo es azul.|🌤️
The grass is [green].|blue,red,purple|הדשא ירוק.|العشب أخضر.|Трава зелёная.|La hierba es verde.|🌱
The sun is [yellow].|blue,black,green|השמש צהובה.|الشمس صفراء.|Солнце жёлтое.|El sol es amarillo.|☀️
Snow is [white].|black,red,brown|השלג לבן.|الثلج أبيض.|Снег белый.|La nieve es blanca.|❄️
My favorite color is purple.||הצבע האהוב עליי הוא סגול.|لوني المفضل هو البنفسجي.|Мой любимый цвет — фиолетовый.|Mi color favorito es el morado.|🟣
What color is it?||איזה צבע זה?|ما لونه؟|Какого это цвета?|¿De qué color es?|🎨`
  },
  numbers: {
    title: 'Numbers', sub: 'Count from 1 to 10', icon: '🔢',
    words: `
one|1️⃣|num|אחת|واحد|один|uno
two|2️⃣|num|שתיים|اثنان|два|dos
three|3️⃣|num|שלוש|ثلاثة|три|tres
four|4️⃣|num|ארבע|أربعة|четыре|cuatro
five|5️⃣|num|חמש|خمسة|пять|cinco
six|6️⃣|num|שש|ستة|шесть|seis
seven|7️⃣|num|שבע|سبعة|семь|siete
eight|8️⃣|num|שמונה|ثمانية|восемь|ocho
nine|9️⃣|num|תשע|تسعة|девять|nueve
ten|🔟|num|עשר|عشرة|десять|diez`,
    phrases: `
I am [five] years old.|cat,red,happy|אני בן חמש.|عمري خمس سنوات.|Мне пять лет.|Tengo cinco años.|🎂
I have [two] hands.|cat,blue,run|יש לי שתי ידיים.|لدي يدان.|У меня две руки.|Tengo dos manos.|🙌
Let's count to ten!||בוא נספור עד עשר!|هيا نعد إلى عشرة!|Давай посчитаем до десяти!|¡Vamos a contar hasta diez!|🔢
How many cats?||כמה חתולים?|كم قطة؟|Сколько кошек?|¿Cuántos gatos?|🐱
A spider has [eight] legs.|red,big,eat|לעכביש יש שמונה רגליים.|للعنكبوت ثمانية أرجل.|У паука восемь ног.|Una araña tiene ocho patas.|🕷️`
  },
  animals: {
    title: 'Animals', sub: 'Cows, ducks and more', icon: '🐮',
    words: `
cow|🐮|n|פרה|بقرة|корова|vaca
horse|🐴|n|סוס|حصان|лошадь|caballo
duck|🦆|n|ברווז|بطة|утка|pato
bird|🐦|n|ציפור|طائر|птица|pájaro
monkey|🐵|n|קוף|قرد|обезьяна|mono
elephant|🐘|n|פיל|فيل|слон|elefante
frog|🐸|n|צפרדע|ضفدع|лягушка|rana
bear|🐻|n|דוב|دب|медведь|oso
mouse|🐭|n|עכבר|فأر|мышь|ratón
sheep|🐑|n|כבשה|خروف|овца|oveja
tiger|🐯|n|נמר|نمر|тигр|tigre
butterfly|🦋|n|פרפר|فراشة|бабочка|mariposa`,
    phrases: `
The cow says moo.||הפרה אומרת מוּ.|البقرة تقول مو.|Корова говорит «му».|La vaca dice mu.|🐮
I [see] a bird.|is,am,are|אני רואה ציפור.|أرى طائرًا.|Я вижу птицу.|Veo un pájaro.|🐦
The elephant is [big].|fly,eat,the|הפיל גדול.|الفيل كبير.|Слон большой.|El elefante es grande.|🐘
The mouse is [small].|run,the,a|העכבר קטן.|الفأر صغير.|Мышь маленькая.|El ratón es pequeño.|🐭
A frog can [jump].|big,red,the|צפרדע יכולה לקפוץ.|الضفدع يستطيع القفز.|Лягушка умеет прыгать.|Una rana puede saltar.|🐸
Monkeys like bananas.||קופים אוהבים בננות.|القرود تحب الموز.|Обезьяны любят бананы.|A los monos les gustan los plátanos.|🐵`
  },
  food: {
    title: 'Yummy Food', sub: 'Fruit, milk and cake', icon: '🍓',
    words: `
banana|🍌|n|בננה|موزة|банан|plátano
grapes|🍇|n|ענבים|عنب|виноград|uvas
strawberry|🍓|n|תות|فراولة|клубника|fresa
watermelon|🍉|n|אבטיח|بطيخ|арбуз|sandía
bread|🍞|n|לחם|خبز|хлеб|pan
milk|🥛|n|חלב|حليب|молоко|leche
cheese|🧀|n|גבינה|جبن|сыр|queso
cake|🍰|n|עוגה|كعكة|торт|pastel
cookie|🍪|n|עוגייה|بسكويت|печенье|galleta
pizza|🍕|n|פיצה|بيتزا|пицца|pizza
water|💧|n|מים|ماء|вода|agua
carrot|🥕|n|גזר|جزرة|морковь|zanahoria`,
    phrases: `
I am [hungry].|apple,eat,the|אני רעב.|أنا جائع.|Я голоден.|Tengo hambre.|😋
I like [milk].|happy,is,am|אני אוהב חלב.|أحب الحليب.|Я люблю молоко.|Me gusta la leche.|🥛
Can I have water, please?||אפשר לקבל מים, בבקשה?|هل يمكنني الحصول على ماء من فضلك؟|Можно мне воды, пожалуйста?|¿Me das agua, por favor?|💧
The cake is [yummy].|run,dog,the|העוגה טעימה.|الكعكة لذيذة.|Торт вкусный.|El pastel está rico.|🍰
Thank you, Mom!||תודה, אמא!|شكرًا يا أمي!|Спасибо, мама!|¡Gracias, mamá!|💕`
  },
  family: {
    title: 'My Family', sub: 'Mom, dad and me', icon: '👨‍👩‍👧',
    words: `
mom|👩|n|אמא|أمي|мама|mamá
dad|👨|n|אבא|أبي|папа|papá
baby|👶|n|תינוק|طفل رضيع|малыш|bebé
brother|👦|n|אח|أخ|брат|hermano
sister|👧|n|אחות|أخت|сестра|hermana
grandma|👵|n|סבתא|جدة|бабушка|abuela
grandpa|👴|n|סבא|جد|дедушка|abuelo
family|👨‍👩‍👧|n|משפחה|عائلة|семья|familia
home|🏠|n|בית|منزل|дом|casa
love|❤️|n|אהבה|حب|любовь|amor`,
    phrases: `
This is my [mom].|is,red,run|זאת אמא שלי.|هذه أمي.|Это моя мама.|Esta es mi mamá.|👩
I love my family.||אני אוהב את המשפחה שלי.|أحب عائلتي.|Я люблю свою семью.|Quiero a mi familia.|❤️
My brother is [tall].|cat,eat,a|אחי גבוה.|أخي طويل.|Мой брат высокий.|Mi hermano es alto.|👦
Grandma makes cookies.||סבתא מכינה עוגיות.|جدتي تصنع البسكويت.|Бабушка печёт печенье.|La abuela hace galletas.|👵
Good night, Dad!||לילה טוב, אבא!|تصبح على خير يا أبي!|Спокойной ночи, папа!|¡Buenas noches, papá!|🌙`
  },
  body: {
    title: 'My Body', sub: 'Eyes, ears and hands', icon: '🖐️',
    words: `
eye|👁️|n|עין|عين|глаз|ojo
ear|👂|n|אוזן|أذن|ухо|oreja
nose|👃|n|אף|أنف|нос|nariz
mouth|👄|n|פה|فم|рот|boca
hand|✋|n|יד|يد|рука|mano
foot|🦶|n|כף רגל|قدم|ступня|pie
arm|💪|n|זרוע|ذراع|рука (плечо)|brazo
leg|🦵|n|רגל|ساق|нога|pierna
hair|💇|n|שיער|شعر|волосы|pelo
tooth|🦷|n|שן|سن|зуб|diente`,
    phrases: `
I have two [eyes].|run,happy,is|יש לי שתי עיניים.|لدي عينان.|У меня два глаза.|Tengo dos ojos.|👀
Touch your nose!||גע באף שלך!|المس أنفك!|Потрогай свой нос!|¡Tócate la nariz!|👃
Clap your [hands].|eat,red,sleep|מחא כפיים!|صفّق بيديك!|Хлопни в ладоши!|¡Aplaude con las manos!|👏
Brush your teeth.||צחצח שיניים.|نظّف أسنانك.|Почисти зубы.|Lávate los dientes.|🦷
I can [wave] my hand.|big,blue,the|אני יכול לנופף ביד.|أستطيع أن ألوّح بيدي.|Я могу помахать рукой.|Puedo saludar con la mano.|👋`
  },
  toys: {
    title: 'Play Time', sub: 'Toys and games', icon: '🧸',
    words: `
car|🚗|n|מכונית|سيارة|машина|coche
teddy bear|🧸|n|דובי|دبدوب|плюшевый мишка|osito de peluche
train|🚂|n|רכבת|قطار|поезд|tren
robot|🤖|n|רובוט|روبوت|робот|robot
balloon|🎈|n|בלון|بالون|воздушный шарик|globo
blocks|🧱|n|קוביות|مكعبات|кубики|bloques
book|📚|n|ספר|كتاب|книга|libro
drum|🥁|n|תוף|طبل|барабан|tambor
puzzle|🧩|n|פאזל|أحجية|пазл|rompecabezas
bike|🚲|n|אופניים|دراجة|велосипед|bicicleta
play|🎮|v|לשחק|يلعب|играть|jugar`,
    phrases: `
Let's [play]!|red,cat,is|בוא נשחק!|هيا نلعب!|Давай играть!|¡Vamos a jugar!|🎉
I have a red [car].|eat,run,is|יש לי מכונית אדומה.|لدي سيارة حمراء.|У меня есть красная машина.|Tengo un coche rojo.|🚗
Where is my teddy bear?||איפה הדובי שלי?|أين دبدوبي؟|Где мой мишка?|¿Dónde está mi osito?|🧸
Can I play too?||אפשר לשחק גם?|هل يمكنني اللعب أيضًا؟|Можно мне тоже поиграть?|¿Puedo jugar también?|🙋
The robot can [dance].|blue,big,the|הרובוט יכול לרקוד.|الروبوت يستطيع الرقص.|Робот умеет танцевать.|El robot puede bailar.|🤖`
  },

  greet: {
    title: 'Greetings & Introductions', sub: 'Hello, how are you?', icon: '👋',
    words: `
hello|👋|other|שלום|مرحبًا|привет|hola
goodbye|🙋|other|להתראות|مع السلامة|до свидания|adiós
please|🙏|other|בבקשה|من فضلك|пожалуйста|por favor
thank you|💖|other|תודה|شكرًا|спасибо|gracias
yes|✅|other|כן|نعم|да|sí
no|❌|other|לא|لا|нет|no
name|📛|n|שם|اسم|имя|nombre
friend|🤝|n|חבר|صديق|друг|amigo
morning|🌅|n|בוקר|صباح|утро|mañana
sorry|😔|other|סליחה|آسف|извините|lo siento
nice|😊|adj|נחמד|لطيف|приятный|agradable
meet|🧑‍🤝‍🧑|v|לפגוש|يقابل|встречать|conocer`,
    phrases: `
Hello! How are you?||שלום! מה שלומך?|مرحبًا! كيف حالك؟|Привет! Как дела?|¡Hola! ¿Cómo estás?|👋
I am [good], thank you.|book,from,hello|אני בסדר, תודה.|أنا بخير، شكرًا.|Я в порядке, спасибо.|Estoy bien, gracias.|🙂
What's your [name]?|from,good,meet|מה השם שלך?|ما اسمك؟|Как тебя зовут?|¿Cómo te llamas?|📛
My name is Lu.||קוראים לי לו.|اسمي لو.|Меня зовут Лу.|Me llamo Lu.|🐱
Nice to [meet] you.|name,fine,hello|נעים להכיר.|سررت بلقائك.|Приятно познакомиться.|Encantado de conocerte.|🤝
Where are you [from]?|name,good,meet|מאיפה אתה?|من أين أنت؟|Откуда ты?|¿De dónde eres?|🌍
Good [morning]!|name,from,please|בוקר טוב!|صباح الخير!|Доброе утро!|¡Buenos días!|🌅
See you tomorrow!||נתראה מחר!|أراك غدًا!|До завтра!|¡Hasta mañana!|📅`
  },
  school: {
    title: 'At School', sub: 'Books, pens and teachers', icon: '🏫',
    words: `
teacher|👩‍🏫|n|מורה|معلم|учитель|profesor
student|🧑‍🎓|n|תלמיד|طالب|ученик|estudiante
school|🏫|n|בית ספר|مدرسة|школа|escuela
pencil|✏️|n|עיפרון|قلم رصاص|карандаш|lápiz
pen|🖊️|n|עט|قلم|ручка|bolígrafo
notebook|📓|n|מחברת|دفتر|тетрадь|cuaderno
bag|🎒|n|תיק|حقيبة|рюкзак|mochila
homework|📝|n|שיעורי בית|واجب منزلي|домашнее задание|deberes
computer|💻|n|מחשב|حاسوب|компьютер|ordenador
read|📖|v|לקרוא|يقرأ|читать|leer
write|✍️|v|לכתוב|يكتب|писать|escribir
learn|🧠|v|ללמוד|يتعلم|учиться|aprender`,
    phrases: `
Open your [books], please.|happy,run,blue|פתחו את הספרים, בבקשה.|افتحوا كتبكم من فضلكم.|Откройте книги, пожалуйста.|Abran sus libros, por favor.|📚
Can I borrow a pencil?||אפשר לשאול עיפרון?|هل يمكنني استعارة قلم رصاص؟|Можно взять карандаш?|¿Me prestas un lápiz?|✏️
I [have] a lot of homework.|has,is,am|יש לי הרבה שיעורי בית.|لدي الكثير من الواجبات.|У меня много домашних заданий.|Tengo muchos deberes.|📝
My favorite subject is math.||המקצוע האהוב עליי הוא מתמטיקה.|مادتي المفضلة هي الرياضيات.|Мой любимый предмет — математика.|Mi asignatura favorita es matemáticas.|➗
The teacher [is] very nice.|are,am,be|המורה מאוד נחמד.|المعلم لطيف جدًا.|Учитель очень добрый.|El profesor es muy simpático.|👩‍🏫
I don't understand.||אני לא מבין.|لا أفهم.|Я не понимаю.|No entiendo.|🤔`
  },
  hobbies: {
    title: 'Hobbies & Sports', sub: 'Music, games and fun', icon: '⚽',
    words: `
football|⚽|n|כדורגל|كرة القدم|футбол|fútbol
basketball|🏀|n|כדורסל|كرة السلة|баскетбол|baloncesto
music|🎵|n|מוזיקה|موسيقى|музыка|música
dance|💃|v|לרקוד|يرقص|танцевать|bailar
sing|🎤|v|לשיר|يغني|петь|cantar
swim|🏊|v|לשחות|يسبح|плавать|nadar
draw|🎨|v|לצייר|يرسم|рисовать|dibujar
game|🎲|n|משחק|لعبة|игра|juego
movie|🎬|n|סרט|فيلم|фильм|película
guitar|🎸|n|גיטרה|غيتار|гитара|guitarra
run|🏃|v|לרוץ|يركض|бегать|correr
camera|📷|n|מצלמה|كاميرا|камера|cámara`,
    phrases: `
I like [playing] football.|play,plays,played|אני אוהב לשחק כדורגל.|أحب لعب كرة القدم.|Я люблю играть в футбол.|Me gusta jugar al fútbol.|⚽
Do you play the guitar?||אתה מנגן בגיטרה?|هل تعزف على الغيتار؟|Ты играешь на гитаре?|¿Tocas la guitarra?|🎸
She [can] swim very fast.|cans,is,do|היא יודעת לשחות מהר מאוד.|هي تستطيع السباحة بسرعة كبيرة.|Она умеет очень быстро плавать.|Ella sabe nadar muy rápido.|🏊
Let's watch a movie tonight.||בוא נראה סרט הערב.|هيا نشاهد فيلمًا الليلة.|Давай посмотрим фильм сегодня вечером.|Veamos una película esta noche.|🎬
What do you do for fun?||מה אתה עושה בשביל הכיף?|ماذا تفعل للمتعة؟|Чем ты занимаешься для удовольствия?|¿Qué haces para divertirte?|🎉
My hobby [is] drawing.|are,am,be|התחביב שלי הוא ציור.|هوايتي هي الرسم.|Моё хобби — рисование.|Mi pasatiempo es dibujar.|🎨`
  },
  routine: {
    title: 'Daily Routine', sub: 'Wake up, eat, sleep', icon: '⏰',
    words: `
wake up|⏰|v|להתעורר|يستيقظ|просыпаться|despertarse
eat|🍽️|v|לאכול|يأكل|есть|comer
drink|🥤|v|לשתות|يشرب|пить|beber
sleep|😴|v|לישון|ينام|спать|dormir
go|🚶|v|ללכת|يذهب|идти|ir
shower|🚿|n|מקלחת|دش|душ|ducha
breakfast|🥞|n|ארוחת בוקר|فطور|завтрак|desayuno
lunch|🥪|n|ארוחת צהריים|غداء|обед|almuerzo
dinner|🍝|n|ארוחת ערב|عشاء|ужин|cena
clock|🕐|n|שעון|ساعة|часы|reloj
early|🐓|adj|מוקדם|مبكر|ранний|temprano
late|🐢|adj|מאוחר|متأخر|поздний|tarde`,
    phrases: `
I wake up at seven o'clock.||אני מתעורר בשבע.|أستيقظ في الساعة السابعة.|Я просыпаюсь в семь часов.|Me despierto a las siete.|⏰
I [eat] breakfast every day.|eats,eating,to eat|אני אוכל ארוחת בוקר כל יום.|أتناول الفطور كل يوم.|Я завтракаю каждый день.|Desayuno todos los días.|🥞
She [goes] to school by bus.|go,going,gone|היא נוסעת לבית הספר באוטובוס.|تذهب إلى المدرسة بالحافلة.|Она ездит в школу на автобусе.|Ella va a la escuela en autobús.|🚌
I take a shower in the evening.||אני מתקלח בערב.|أستحم في المساء.|Я принимаю душ вечером.|Me ducho por la noche.|🚿
What time is it?||מה השעה?|كم الساعة؟|Который час?|¿Qué hora es?|🕐
I go to bed [at] ten.|in,on,of|אני הולך לישון בעשר.|أذهب إلى السرير في العاشرة.|Я ложусь спать в десять.|Me acuesto a las diez.|🛏️`
  },
  feelings: {
    title: 'Feelings', sub: 'Happy, sad, excited', icon: '😀',
    words: `
happy|😀|adj|שמח|سعيد|счастливый|feliz
sad|😢|adj|עצוב|حزين|грустный|triste
angry|😠|adj|כועס|غاضب|злой|enfadado
tired|😩|adj|עייף|متعب|усталый|cansado
scared|😨|adj|מפוחד|خائف|испуганный|asustado
excited|🤩|adj|נרגש|متحمس|взволнованный|emocionado
bored|🥱|adj|משועמם|ملول|скучающий|aburrido
hungry|😋|adj|רעב|جائع|голодный|hambriento
surprised|😮|adj|מופתע|متفاجئ|удивлённый|sorprendido
calm|😌|adj|רגוע|هادئ|спокойный|tranquilo
proud|🏅|adj|גאה|فخور|гордый|orgulloso
nervous|😬|adj|לחוץ|متوتر|нервный|nervioso`,
    phrases: `
I feel [happy] today.|run,book,eat|אני מרגיש שמח היום.|أشعر بالسعادة اليوم.|Сегодня я счастлив.|Hoy me siento feliz.|😀
Why are you sad?||למה אתה עצוב?|لماذا أنت حزين؟|Почему ты грустишь?|¿Por qué estás triste?|😢
I am so [tired].|tire,tiring,tires|אני כל כך עייף.|أنا متعب جدًا.|Я так устал.|Estoy muy cansado.|😩
Don't be scared.||אל תפחד.|لا تخف.|Не бойся.|No tengas miedo.|🤗
We are excited about the trip!||אנחנו נרגשים לקראת הטיול!|نحن متحمسون للرحلة!|Мы в восторге от поездки!|¡Estamos emocionados por el viaje!|🤩
He [is] angry with me.|are,am,be|הוא כועס עליי.|هو غاضب مني.|Он злится на меня.|Él está enfadado conmigo.|😠`
  },
  weather: {
    title: 'Weather & Seasons', sub: 'Sun, rain and snow', icon: '🌦️',
    words: `
sunny|🌞|adj|שמשי|مشمس|солнечный|soleado
rain|🌧️|n|גשם|مطر|дождь|lluvia
snow|❄️|n|שלג|ثلج|снег|nieve
wind|💨|n|רוח|رياح|ветер|viento
cloud|☁️|n|ענן|سحابة|облако|nube
hot|🥵|adj|חם|حار|жаркий|caluroso
cold|🥶|adj|קר|بارد|холодный|frío
summer|🏖️|n|קיץ|صيف|лето|verano
winter|⛄|n|חורף|شتاء|зима|invierno
spring|🌷|n|אביב|ربيع|весна|primavera
autumn|🍂|n|סתיו|خريف|осень|otoño
rainbow|🌈|n|קשת בענן|قوس قزح|радуга|arcoíris`,
    phrases: `
It's [sunny] today.|rain,cloud,wind|היום שמשי.|الجو مشمس اليوم.|Сегодня солнечно.|Hoy hace sol.|🌞
It's raining outside.||יורד גשם בחוץ.|إنها تمطر في الخارج.|На улице идёт дождь.|Está lloviendo afuera.|🌧️
Take your umbrella!||קח את המטרייה שלך!|خذ مظلتك!|Возьми зонт!|¡Lleva tu paraguas!|☂️
It is very [cold] in winter.|summer,rain,sun|קר מאוד בחורף.|الجو بارد جدًا في الشتاء.|Зимой очень холодно.|Hace mucho frío en invierno.|🥶
What's the weather like?||איך מזג האוויר?|كيف الطقس؟|Какая погода?|¿Qué tiempo hace?|🌤️
I love summer.||אני אוהב את הקיץ.|أحب الصيف.|Я люблю лето.|Me encanta el verano.|🏖️`
  },
  clothes: {
    title: 'Clothes', sub: 'Shirts, shoes and hats', icon: '👕',
    words: `
shirt|👕|n|חולצה|قميص|рубашка|camisa
pants|👖|n|מכנסיים|بنطال|брюки|pantalones
dress|👗|n|שמלה|فستان|платье|vestido
shoes|👟|n|נעליים|حذاء|обувь|zapatos
socks|🧦|n|גרביים|جوارب|носки|calcetines
jacket|🧥|n|מעיל|جاكيت|куртка|chaqueta
cap|🧢|n|כובע מצחייה|قبعة|кепка|gorra
scarf|🧣|n|צעיף|وشاح|шарф|bufanda
gloves|🧤|n|כפפות|قفازات|перчатки|guantes
glasses|👓|n|משקפיים|نظارات|очки|gafas
boots|🥾|n|מגפיים|جزمة|ботинки|botas
wear|👚|v|ללבוש|يرتدي|носить|llevar`,
    phrases: `
I [am] wearing a blue shirt.|is,are,be|אני לובש חולצה כחולה.|أرتدي قميصًا أزرق.|На мне синяя рубашка.|Llevo una camisa azul.|👕
Put on your jacket.||תלבש את המעיל שלך.|البس جاكيتك.|Надень куртку.|Ponte la chaqueta.|🧥
These shoes are too small.||הנעליים האלה קטנות מדי.|هذا الحذاء صغير جدًا.|Эти ботинки слишком малы.|Estos zapatos son demasiado pequeños.|👟
I like your [dress]!|wears,wearing,cold|אני אוהבת את השמלה שלך!|يعجبني فستانك!|Мне нравится твоё платье!|¡Me gusta tu vestido!|👗
Where are my socks?||איפה הגרביים שלי?|أين جواربي؟|Где мои носки?|¿Dónde están mis calcetines?|🧦
Wear gloves, it's cold.||תלבש כפפות, קר.|ارتدِ قفازات، الجو بارد.|Надень перчатки, холодно.|Ponte guantes, hace frío.|🧤`
  },
  town: {
    title: 'Around Town', sub: 'Parks, shops and buses', icon: '🏙️',
    words: `
park|🏞️|n|פארק|حديقة|парк|parque
shop|🏪|n|חנות|متجر|магазин|tienda
hospital|🏥|n|בית חולים|مستشفى|больница|hospital
library|🏛️|n|ספרייה|مكتبة|библиотека|biblioteca
bus|🚌|n|אוטובוס|حافلة|автобус|autobús
street|🛣️|n|רחוב|شارع|улица|calle
bank|🏦|n|בנק|بنك|банк|banco
cinema|🎦|n|קולנוע|سينما|кинотеатр|cine
police|🚓|n|משטרה|شرطة|полиция|policía
zoo|🦒|n|גן חיות|حديقة حيوانات|зоопарк|zoológico
bridge|🌉|n|גשר|جسر|мост|puente`,
    phrases: `
The park is [near] my house.|nears,nearly,at|הפארק קרוב לבית שלי.|الحديقة قريبة من منزلي.|Парк рядом с моим домом.|El parque está cerca de mi casa.|🏞️
Let's go to the zoo!||בוא נלך לגן החיות!|هيا نذهب إلى حديقة الحيوانات!|Пойдём в зоопарк!|¡Vamos al zoológico!|🦒
The bus [is] late again.|are,am,be|האוטובוס שוב מאחר.|الحافلة متأخرة مرة أخرى.|Автобус опять опаздывает.|El autobús llega tarde otra vez.|🚌
I borrow books from the library.||אני שואל ספרים מהספרייה.|أستعير الكتب من المكتبة.|Я беру книги в библиотеке.|Saco libros de la biblioteca.|🏛️
Is there a shop near here?||יש חנות קרובה לכאן?|هل يوجد متجر قريب من هنا؟|Здесь рядом есть магазин?|¿Hay una tienda cerca de aquí?|🏪
Cross the street carefully.||חצה את הכביש בזהירות.|اعبر الشارع بحذر.|Переходи улицу осторожно.|Cruza la calle con cuidado.|🚸`
  },

  daily: {
    title: 'Daily Conversation', sub: 'Plans, help and small talk', icon: '💬',
    words: `
today|📌|other|היום|اليوم|сегодня|hoy
tomorrow|🌄|other|מחר|غدًا|завтра|mañana
yesterday|⏪|other|אתמול|أمس|вчера|ayer
busy|🐝|adj|עסוק|مشغول|занятой|ocupado
free|🕊️|adj|פנוי|متفرغ|свободный|libre
weekend|🎉|n|סוף שבוע|عطلة نهاية الأسبوع|выходные|fin de semana
plan|🗒️|n|תוכנית|خطة|план|plan
talk|💬|v|לדבר|يتحدث|разговаривать|hablar
call|📞|v|להתקשר|يتصل|звонить|llamar
help|🆘|v|לעזור|يساعد|помогать|ayudar
understand|💡|v|להבין|يفهم|понимать|entender
agree|👍|v|להסכים|يوافق|соглашаться|estar de acuerdo`,
    phrases: `
How are you?||מה שלומך?|كيف حالك؟|Как дела?|¿Cómo estás?|🙂
What are you doing this weekend?||מה אתה עושה בסוף השבוע הזה?|ماذا ستفعل في عطلة نهاية الأسبوع هذه؟|Что ты делаешь в эти выходные?|¿Qué haces este fin de semana?|🎉
I'm [busy] today. Maybe tomorrow?|busily,business,yesterday|אני עסוק היום. אולי מחר?|أنا مشغول اليوم. ربما غدًا؟|Я сегодня занят. Может, завтра?|Hoy estoy ocupado. ¿Quizás mañana?|🐝
Could you [help] me, please?|helps,helping,helped|תוכל לעזור לי, בבקשה?|هل يمكنك مساعدتي من فضلك؟|Не могли бы вы мне помочь?|¿Podría ayudarme, por favor?|🆘
Can you speak more slowly?||תוכל לדבר לאט יותר?|هل يمكنك التحدث ببطء أكثر؟|Можете говорить помедленнее?|¿Puede hablar más despacio?|🐢
I'll call you later.||אני אתקשר אליך אחר כך.|سأتصل بك لاحقًا.|Я позвоню тебе позже.|Te llamo más tarde.|📞
I [agree] with you.|agrees,agreeing,agreement|אני מסכים איתך.|أتفق معك.|Я с тобой согласен.|Estoy de acuerdo contigo.|👍`
  },
  restaurant: {
    title: 'Food & Restaurants', sub: 'Order like a pro', icon: '🍽️',
    words: `
menu|📋|n|תפריט|قائمة الطعام|меню|menú
waiter|🤵|n|מלצר|نادل|официант|camarero
bill|🧾|n|חשבון|فاتورة|счёт|cuenta
coffee|☕|n|קפה|قهوة|кофе|café
tea|🍵|n|תה|شاي|чай|té
salad|🥗|n|סלט|سلطة|салат|ensalada
soup|🍲|n|מרק|حساء|суп|sopa
chicken|🍗|n|עוף|دجاج|курица|pollo
rice|🍚|n|אורז|أرز|рис|arroz
dessert|🍨|n|קינוח|حلوى|десерт|postre
order|🛎️|v|להזמין|يطلب|заказывать|pedir
delicious|🤤|adj|טעים|لذيذ|вкусный|delicioso`,
    phrases: `
A table for two, please.||שולחן לשניים, בבקשה.|طاولة لشخصين من فضلك.|Столик на двоих, пожалуйста.|Una mesa para dos, por favor.|🍽️
Can I see the [menu], please?|eat,delicious,ordering|אפשר לראות את התפריט, בבקשה?|هل يمكنني رؤية القائمة من فضلك؟|Можно посмотреть меню, пожалуйста?|¿Puedo ver la carta, por favor?|📋
I'd like a coffee, please.||אני רוצה קפה, בבקשה.|أريد قهوة من فضلك.|Мне кофе, пожалуйста.|Quisiera un café, por favor.|☕
Are you ready to [order]?|menu,delicious,orders|אתם מוכנים להזמין?|هل أنتم مستعدون للطلب؟|Вы готовы сделать заказ?|¿Están listos para pedir?|🛎️
The soup is delicious.||המרק טעים.|الحساء لذيذ.|Суп очень вкусный.|La sopa está deliciosa.|🍲
Could we have the bill, please?||אפשר לקבל את החשבון, בבקשה?|هل يمكننا الحصول على الفاتورة من فضلك؟|Можно счёт, пожалуйста?|¿Nos trae la cuenta, por favor?|🧾
I [don't] eat meat.|doesn't,isn't,not|אני לא אוכל בשר.|أنا لا آكل اللحم.|Я не ем мясо.|No como carne.|🥦`
  },
  travel: {
    title: 'Travel & Directions', sub: 'Airports, hotels, maps', icon: '✈️',
    words: `
airport|🛫|n|שדה תעופה|مطار|аэропорт|aeropuerto
ticket|🎫|n|כרטיס|تذكرة|билет|billete
passport|🛂|n|דרכון|جواز سفر|паспорт|pasaporte
hotel|🏨|n|מלון|فندق|отель|hotel
map|🗺️|n|מפה|خريطة|карта|mapa
suitcase|🧳|n|מזוודה|حقيبة سفر|чемодан|maleta
taxi|🚕|n|מונית|سيارة أجرة|такси|taxi
left|⬅️|other|שמאלה|يسار|налево|izquierda
right|➡️|other|ימינה|يمين|направо|derecha
straight|⬆️|other|ישר|مستقيم|прямо|recto
station|🚉|n|תחנה|محطة|вокзал|estación
flight|✈️|n|טיסה|رحلة جوية|рейс|vuelo`,
    phrases: `
Where is the train station?||איפה תחנת הרכבת?|أين محطة القطار؟|Где вокзал?|¿Dónde está la estación de tren?|🚉
Turn [left] at the corner.|leave,lefts,ticket|פנה שמאלה בפינה.|انعطف يسارًا عند الزاوية.|Поверните налево на углу.|Gire a la izquierda en la esquina.|⬅️
Go straight ahead.||לך ישר.|امشِ إلى الأمام مباشرة.|Идите прямо.|Siga todo recto.|⬆️
I'd like a ticket to London.||אני רוצה כרטיס ללונדון.|أريد تذكرة إلى لندن.|Мне билет до Лондона.|Quisiera un billete a Londres.|🎫
How [much] is a taxi to the airport?|many,more,very|כמה עולה מונית לשדה התעופה?|كم تكلفة سيارة الأجرة إلى المطار؟|Сколько стоит такси до аэропорта?|¿Cuánto cuesta un taxi al aeropuerto?|🚕
I have a reservation.||יש לי הזמנה.|لدي حجز.|У меня есть бронь.|Tengo una reserva.|🏨
My flight [is] delayed.|are,am,be|הטיסה שלי מתעכבת.|رحلتي متأخرة.|Мой рейс задерживается.|Mi vuelo está retrasado.|✈️`
  },
  shopping: {
    title: 'Shopping & Money', sub: 'Prices, sizes, paying', icon: '🛍️',
    words: `
money|💵|n|כסף|مال|деньги|dinero
price|🏷️|n|מחיר|سعر|цена|precio
cheap|💲|adj|זול|رخيص|дешёвый|barato
expensive|💎|adj|יקר|غالٍ|дорогой|caro
buy|🛍️|v|לקנות|يشتري|покупать|comprar
pay|💳|v|לשלם|يدفع|платить|pagar
size|📏|n|מידה|مقاس|размер|talla
cash|💶|n|מזומן|نقود|наличные|efectivo
sale|🔖|n|מבצע|تخفيضات|распродажа|rebajas
market|🧺|n|שוק|سوق|рынок|mercado
try on|🪞|v|למדוד|يجرب|примерять|probarse
change|🔄|n|עודף|الباقي|сдача|cambio`,
    phrases: `
How much is this?||כמה זה עולה?|بكم هذا؟|Сколько это стоит?|¿Cuánto cuesta esto?|🏷️
It's too [expensive].|expense,expensively,price|זה יקר מדי.|إنه غالٍ جدًا.|Это слишком дорого.|Es demasiado caro.|💎
Can I try it on?||אפשר למדוד את זה?|هل يمكنني تجربته؟|Можно примерить?|¿Me lo puedo probar?|🪞
Do you have a smaller size?||יש לכם מידה קטנה יותר?|هل لديك مقاس أصغر؟|У вас есть размер поменьше?|¿Tiene una talla más pequeña?|📏
Can I [pay] by card?|pays,paid,paying|אפשר לשלם בכרטיס?|هل يمكنني الدفع بالبطاقة؟|Можно оплатить картой?|¿Puedo pagar con tarjeta?|💳
I'm just looking, thanks.||אני רק מסתכל, תודה.|أنا أتفرج فقط، شكرًا.|Я просто смотрю, спасибо.|Solo estoy mirando, gracias.|👀
Keep the change.||תשאיר את העודף.|احتفظ بالباقي.|Сдачи не надо.|Quédese con el cambio.|🔄`
  },
  work: {
    title: 'Work & Office', sub: 'Jobs, meetings, emails', icon: '💼',
    words: `
job|💼|n|עבודה|وظيفة|работа|trabajo
office|🏢|n|משרד|مكتب|офис|oficina
meeting|👥|n|פגישה|اجتماع|встреча|reunión
boss|👔|n|בוס|مدير|начальник|jefe
colleague|🧑‍💼|n|עמית לעבודה|زميل|коллега|colega
email|📧|n|אימייל|بريد إلكتروني|электронное письмо|correo electrónico
salary|💰|n|משכורת|راتب|зарплата|salario
interview|🎙️|n|ראיון|مقابلة|собеседование|entrevista
project|📊|n|פרויקט|مشروع|проект|proyecto
deadline|⏳|n|מועד אחרון|موعد نهائي|дедлайн|fecha límite
work|🛠️|v|לעבוד|يعمل|работать|trabajar
send|📤|v|לשלוח|يرسل|отправлять|enviar`,
    phrases: `
What do you do for a living?||במה אתה עובד?|ماذا تعمل؟|Кем вы работаете?|¿A qué te dedicas?|💼
I [work] in an office.|works,working,worker|אני עובד במשרד.|أعمل في مكتب.|Я работаю в офисе.|Trabajo en una oficina.|🏢
The meeting starts at nine.||הפגישה מתחילה בתשע.|يبدأ الاجتماع في التاسعة.|Встреча начинается в девять.|La reunión empieza a las nueve.|👥
I'll send you an [email].|emails,sending,meet|אשלח לך אימייל.|سأرسل لك بريدًا إلكترونيًا.|Я отправлю вам письмо.|Te enviaré un correo.|📧
Can we move the deadline?||אפשר לדחות את המועד האחרון?|هل يمكننا تأجيل الموعد النهائي؟|Можно перенести дедлайн?|¿Podemos mover la fecha límite?|⏳
I have a job interview tomorrow.||יש לי ראיון עבודה מחר.|لدي مقابلة عمل غدًا.|Завтра у меня собеседование.|Mañana tengo una entrevista de trabajo.|🎙️
She [has] worked here for five years.|have,is,having|היא עובדת כאן כבר חמש שנים.|إنها تعمل هنا منذ خمس سنوات.|Она работает здесь пять лет.|Ella lleva cinco años trabajando aquí.|🏅`
  },
  health: {
    title: 'Health & Doctor', sub: 'Feeling sick? Say it!', icon: '🩺',
    words: `
doctor|🩺|n|רופא|طبيب|врач|médico
medicine|💊|n|תרופה|دواء|лекарство|medicina
headache|🤕|n|כאב ראש|صداع|головная боль|dolor de cabeza
fever|🤒|n|חום|حمى|температура|fiebre
sick|🤢|adj|חולה|مريض|больной|enfermo
pain|😣|n|כאב|ألم|боль|dolor
pharmacy|⚕️|n|בית מרקחת|صيدلية|аптека|farmacia
appointment|🗓️|n|תור|موعد|приём|cita
healthy|🍏|adj|בריא|صحي|здоровый|sano
rest|🛌|v|לנוח|يرتاح|отдыхать|descansar
cough|😷|n|שיעול|سعال|кашель|tos
hurt|🩹|v|לכאוב|يؤلم|болеть|doler`,
    phrases: `
I don't feel well.||אני לא מרגיש טוב.|لا أشعر أنني بخير.|Я плохо себя чувствую.|No me siento bien.|🤒
I have a [headache].|headaches,hurt,sick|יש לי כאב ראש.|لدي صداع.|У меня болит голова.|Tengo dolor de cabeza.|🤕
I need to see a doctor.||אני צריך לראות רופא.|أحتاج إلى رؤية طبيب.|Мне нужно к врачу.|Necesito ver a un médico.|🩺
Take this medicine twice a day.||קח את התרופה הזאת פעמיים ביום.|تناول هذا الدواء مرتين في اليوم.|Принимайте это лекарство два раза в день.|Tome este medicamento dos veces al día.|💊
Where does it [hurt]?|hurts,hurting,pain|איפה כואב לך?|أين يؤلمك؟|Где болит?|¿Dónde le duele?|🩹
I'd like to make an appointment.||אני רוצה לקבוע תור.|أود حجز موعد.|Я хотел бы записаться на приём.|Quisiera pedir una cita.|🗓️
You should rest at home.||כדאי לך לנוח בבית.|يجب أن ترتاح في المنزل.|Вам стоит отдохнуть дома.|Debería descansar en casa.|🛌`
  },
  time: {
    title: 'Time & Dates', sub: 'Days, weeks and years', icon: '📅',
    words: `
hour|⌛|n|שעה|ساعة|час|hora
minute|⏱️|n|דקה|دقيقة|минута|minuto
day|🌤️|n|יום|يوم|день|día
week|📆|n|שבוע|أسبوع|неделя|semana
month|📅|n|חודש|شهر|месяц|mes
year|🎆|n|שנה|سنة|год|año
birthday|🎂|n|יום הולדת|عيد ميلاد|день рождения|cumpleaños
afternoon|🌇|n|אחר הצהריים|بعد الظهر|после обеда|tarde
evening|🌆|n|ערב|مساء|вечер|noche
always|♾️|other|תמיד|دائمًا|всегда|siempre
never|🚫|other|אף פעם|أبدًا|никогда|nunca
often|🔁|other|לעתים קרובות|غالبًا|часто|a menudo`,
    phrases: `
What day is it today?||איזה יום היום?|ما هو اليوم؟|Какой сегодня день?|¿Qué día es hoy?|📅
My birthday is [in] May.|on,at,of|יום ההולדת שלי במאי.|عيد ميلادي في مايو.|Мой день рождения в мае.|Mi cumpleaños es en mayo.|🎂
See you [on] Monday.|in,at,of|נתראה ביום שני.|أراك يوم الاثنين.|Увидимся в понедельник.|Nos vemos el lunes.|👋
I always drink coffee in the morning.||אני תמיד שותה קפה בבוקר.|أشرب القهوة دائمًا في الصباح.|Я всегда пью кофе утром.|Siempre tomo café por la mañana.|☕
The store opens at nine [in] the morning.|on,at,of|החנות נפתחת בתשע בבוקר.|يفتح المتجر في التاسعة صباحًا.|Магазин открывается в девять утра.|La tienda abre a las nueve de la mañana.|🏪
I'll be back in ten minutes.||אחזור בעוד עשר דקות.|سأعود بعد عشر دقائق.|Я вернусь через десять минут.|Vuelvo en diez minutos.|⏱️`
  }
};

const TRACKS = {
  kids: ['abc', 'colors', 'numbers', 'animals', 'food', 'family', 'body', 'toys'],
  teens: ['greet', 'school', 'hobbies', 'routine', 'feelings', 'weather', 'clothes', 'town'],
  adults: ['greet', 'daily', 'restaurant', 'travel', 'shopping', 'work', 'health', 'time']
};

const UNIT_COLORS = ['#3B82F6', '#22C55E', '#F97316', '#8B5CF6', '#EC4899', '#14B8A6', '#EAB308', '#EF4444'];

/* Speaking practice conversations. {name} is replaced with the learner's name.
 * accept: keywords - any one heard counts as a good answer. 'any' accepts every answer. */
const DIALOGS = [
  { id: 'meet', title: 'Meet Lu', icon: '🐱', level: 'Everyone', turns: [
    { lu: "Hi! I'm Lu. What's your name?", replies: ['My name is {name}.', "I'm {name}."], accept: 'any' },
    { lu: 'Nice to meet you, {name}! How are you?', replies: ["I'm fine, thank you.", "I'm good, thanks."], accept: ['fine', 'good', 'great', 'ok', 'okay', 'well', 'happy', 'tired', 'not bad'] },
    { lu: 'How old are you?', replies: ["I'm ten years old.", 'I am twenty.'], accept: 'any' },
    { lu: "Cool! What's your favorite color?", replies: ['My favorite color is blue.', 'I like red.'], accept: 'any' },
    { lu: 'Me too! It was fun talking. Goodbye, {name}!', replies: ['Goodbye, Lu!', 'Bye! See you!'], accept: ['bye', 'goodbye', 'see you'] }
  ] },
  { id: 'animals', title: 'Animal Friends', icon: '🐶', level: 'Kids', turns: [
    { lu: 'Look! 🐶 What animal is this?', replies: ["It's a dog!", 'A dog.'], accept: ['dog', 'puppy'] },
    { lu: 'Yes! What does a cat say?', replies: ['Meow!', 'A cat says meow.'], accept: ['meow', 'miau', 'mew', 'miaow'] },
    { lu: 'What color is a banana? 🍌', replies: ['Yellow!', "It's yellow."], accept: ['yellow'] },
    { lu: 'How many legs does a bird have? 🐦', replies: ['Two!', 'A bird has two legs.'], accept: ['two', '2'] },
    { lu: "You're so smart! High five!", replies: ['High five!', 'Thank you, Lu!'], accept: 'any' }
  ] },
  { id: 'school', title: 'At School', icon: '🏫', level: 'Kids & Young', turns: [
    { lu: 'Good morning, class! How are you today?', replies: ["Good morning! I'm fine.", "I'm great, thanks!"], accept: ['morning', 'fine', 'good', 'great', 'ok', 'okay', 'well'] },
    { lu: 'Did you do your homework?', replies: ['Yes, I did.', 'Sorry, I forgot.'], accept: ['yes', 'no', 'did', 'forgot', 'sorry'] },
    { lu: 'Please open your book to page ten.', replies: ['Okay, teacher.', 'Page ten. Okay!'], accept: ['ok', 'okay', 'yes', 'page', 'sure', 'alright', 'all right'] },
    { lu: 'What is two plus two?', replies: ['Two plus two is four.', "It's four."], accept: ['four', '4'] },
    { lu: 'Great job! See you tomorrow.', replies: ['See you tomorrow!', 'Goodbye!'], accept: ['see you', 'bye', 'goodbye', 'tomorrow'] }
  ] },
  { id: 'cafe', title: 'At the Café', icon: '☕', level: 'Young & Adults', turns: [
    { lu: 'Hello! What would you like?', replies: ["I'd like a coffee, please.", 'Can I have a tea, please?'], accept: ['coffee', 'tea', 'water', 'juice', 'like', 'have', 'please'] },
    { lu: 'Sure. Anything to eat?', replies: ['Yes, a sandwich, please.', 'No, thank you.'], accept: 'any' },
    { lu: 'For here or to go?', replies: ['For here, please.', 'To go, please.'], accept: ['here', 'go'] },
    { lu: "That's five dollars.", replies: ['Here you are.', 'Can I pay by card?'], accept: ['here', 'card', 'cash', 'pay', 'okay', 'ok'] },
    { lu: 'Thank you! Have a nice day!', replies: ['Thanks, you too!', 'Thank you, bye!'], accept: ['thank', 'thanks', 'you too', 'bye'] }
  ] },
  { id: 'shop', title: 'Clothes Shopping', icon: '🛍️', level: 'Young & Adults', turns: [
    { lu: 'Hi! Can I help you?', replies: ["I'm looking for a T-shirt.", "I'm just looking, thanks."], accept: 'any' },
    { lu: 'What size do you need?', replies: ['Medium, please.', 'Small, please.'], accept: ['small', 'medium', 'large', 'size', 'big'] },
    { lu: 'What color would you like?', replies: ['Blue, please.', 'Do you have it in black?'], accept: ['red', 'blue', 'green', 'yellow', 'black', 'white', 'pink', 'purple', 'orange', 'brown', 'grey', 'gray', 'color'] },
    { lu: 'Here you go. The fitting room is over there.', replies: ['Thank you. How much is it?', 'Great, thanks!'], accept: 'any' },
    { lu: "It's twenty dollars.", replies: ["Great, I'll take it.", 'Can I pay by card?'], accept: 'any' }
  ] },
  { id: 'airport', title: 'At the Airport', icon: '🛫', level: 'Adults', turns: [
    { lu: 'Good morning. Can I see your passport, please?', replies: ['Here you are.', 'Sure, here it is.'], accept: ['here', 'sure', 'yes', 'of course'] },
    { lu: 'Where are you flying today?', replies: ["I'm flying to London.", 'To New York.'], accept: 'any' },
    { lu: 'Do you have any bags to check?', replies: ['Yes, one suitcase.', 'No, just this bag.'], accept: ['yes', 'no', 'one', 'two', 'bag', 'suitcase'] },
    { lu: 'Would you like a window seat or an aisle seat?', replies: ['A window seat, please.', 'An aisle seat, please.'], accept: ['window', 'aisle', 'isle', 'any', "don't mind"] },
    { lu: "Here's your boarding pass. Have a good flight!", replies: ['Thank you very much!', 'Thanks, bye!'], accept: ['thank', 'thanks', 'bye'] }
  ] },
  { id: 'interview', title: 'Job Interview', icon: '💼', level: 'Adults', turns: [
    { lu: 'Hello, please have a seat. Tell me about yourself.', replies: ["My name is {name}. I'm a hard-working person.", "I'm {name}, and I love learning new things."], accept: 'any' },
    { lu: 'Why do you want this job?', replies: ['Because I love working with people.', 'I want to grow and learn new skills.'], accept: 'any' },
    { lu: 'What are your strengths?', replies: ["I'm organized and friendly.", "I'm a fast learner."], accept: 'any' },
    { lu: 'Do you have any questions for us?', replies: ['When can I start?', 'What are the working hours?'], accept: 'any' },
    { lu: "Thank you for coming. We'll call you soon.", replies: ['Thank you for your time!', 'Thank you. Goodbye!'], accept: ['thank', 'thanks', 'bye', 'goodbye'] }
  ] }
];

const QUEST_POOL = [
  { id: 'lessons2', icon: '📘', title: 'Complete 2 lessons', metric: 'lessons', target: 2, reward: 20 },
  { id: 'xp50', icon: '⚡', title: 'Earn 50 XP', metric: 'xp', target: 50, reward: 20 },
  { id: 'correct20', icon: '✅', title: 'Get 20 correct answers', metric: 'correct', target: 20, reward: 15 },
  { id: 'speak5', icon: '🎤', title: 'Speak English 5 times', metric: 'speaking', target: 5, reward: 20 },
  { id: 'perfect1', icon: '💯', title: 'Finish a lesson with no mistakes', metric: 'perfect', target: 1, reward: 25 },
  { id: 'words5', icon: '📖', title: 'Learn 5 new words', metric: 'words', target: 5, reward: 15 },
  { id: 'flash10', icon: '🃏', title: 'Review 10 flashcards', metric: 'flash', target: 10, reward: 15 },
  { id: 'rush1', icon: '⏱️', title: 'Play a game of Word Rush', metric: 'rush', target: 1, reward: 15 },
  { id: 'test1', icon: '🏆', title: 'Take a test or a quiz', metric: 'tests', target: 1, reward: 25 }
];

const ACHIEVEMENTS = [
  { id: 'first', icon: '👣', title: 'First Step', desc: 'Finish your first lesson', stat: 'lessonsDone', target: 1, color: '#FF9F1C' },
  { id: 'streak3', icon: '🔥', title: '3 Day Streak', desc: 'Learn 3 days in a row', stat: 'bestStreak', target: 3, color: '#FF5A36' },
  { id: 'streak7', icon: '📅', title: 'Week Warrior', desc: 'Learn 7 days in a row', stat: 'bestStreak', target: 7, color: '#EF4444' },
  { id: 'unit1', icon: '🏅', title: 'Unit Master', desc: 'Pass your first unit test', stat: 'testsPassed', target: 1, color: '#22C55E' },
  { id: 'units3', icon: '🧭', title: 'Explorer', desc: 'Pass 3 unit tests', stat: 'testsPassed', target: 3, color: '#14B8A6' },
  { id: 'units8', icon: '👑', title: 'Champion', desc: 'Pass 8 unit tests', stat: 'testsPassed', target: 8, color: '#EAB308' },
  { id: 'speak10', icon: '🎤', title: 'Speaking Pro', desc: 'Speak English 10 times', stat: 'speaking', target: 10, color: '#3B82F6' },
  { id: 'chat', icon: '💬', title: 'Chatterbox', desc: 'Finish a conversation with Lu', stat: 'dialogs', target: 1, color: '#6366F1' },
  { id: 'words50', icon: '📚', title: 'Word Collector', desc: 'Learn 50 words', stat: 'words', target: 50, color: '#8B5CF6' },
  { id: 'words150', icon: '🧙', title: 'Word Wizard', desc: 'Learn 150 words', stat: 'words', target: 150, color: '#A855F7' },
  { id: 'perfect', icon: '💯', title: 'Perfect!', desc: 'A lesson with no mistakes', stat: 'perfect', target: 1, color: '#EC4899' },
  { id: 'lessons10', icon: '🎓', title: '10 Lessons', desc: 'Finish 10 lessons', stat: 'lessonsDone', target: 10, color: '#F59E0B' },
  { id: 'ace', icon: '🏆', title: 'Test Ace', desc: 'Score 100% on a test', stat: 'aces', target: 1, color: '#EAB308' },
  { id: 'xp1000', icon: '⚡', title: 'XP Hero', desc: 'Earn 1000 XP', stat: 'xp', target: 1000, color: '#0EA5E9' },
  { id: 'rush20', icon: '🚀', title: 'Speedy', desc: 'Score 20 in Word Rush', stat: 'rushBest', target: 20, color: '#F43F5E' },
  { id: 'quests10', icon: '🗺️', title: 'Quest Hunter', desc: 'Complete 10 daily quests', stat: 'questsDone', target: 10, color: '#10B981' },
  { id: 'style', icon: '🎩', title: 'Stylish Lu', desc: 'Get a new outfit for Lu', stat: 'outfits', target: 2, color: '#D946EF' }
];

const WARDROBE = [
  { id: 'none', name: 'Just Lu', price: 0 },
  { id: 'cap', name: 'Grad Cap', price: 0 },
  { id: 'bow', name: 'Pink Bow', price: 50 },
  { id: 'party', name: 'Party Hat', price: 60 },
  { id: 'glasses', name: 'Cool Shades', price: 80 },
  { id: 'headphones', name: 'Headphones', price: 100 },
  { id: 'crown', name: 'Royal Crown', price: 150 },
  { id: 'wizard', name: 'Wizard Hat', price: 200 }
];

/* ---------- parse ---------- */
const UNITS = {};
const ALL_WORDS = [];
const WORD_BY_EN = {};

(function parse() {
  for (const id in RAW_UNITS) {
    const r = RAW_UNITS[id];
    const u = { id, title: r.title, sub: r.sub, icon: r.icon, abc: !!r.abc, words: [], phrases: [] };
    r.words.trim().split('\n').forEach(line => {
      const [en, emoji, pos, he, ar, ru, es] = line.split('|').map(s => s.trim());
      const w = { en, emoji, pos, tr: { he, ar, ru, es }, unit: id };
      u.words.push(w);
      if (!WORD_BY_EN[en]) { WORD_BY_EN[en] = w; ALL_WORDS.push(w); }
    });
    if (r.phrases.trim()) r.phrases.trim().split('\n').forEach(line => {
      const [raw, wrong, he, ar, ru, es, emoji] = line.split('|').map(s => s.trim());
      const m = raw.match(/\[([^\]]+)\]/);
      const p = { text: raw.replace(/[\[\]]/g, ''), emoji: emoji || '💬', tr: { he, ar, ru, es }, unit: id };
      if (m && wrong) {
        p.blank = m[1];
        p.before = raw.slice(0, m.index);
        p.after = raw.slice(m.index + m[0].length);
        p.wrong = wrong.split(',').map(s => s.trim());
      }
      u.phrases.push(p);
    });
    UNITS[id] = u;
  }
})();
