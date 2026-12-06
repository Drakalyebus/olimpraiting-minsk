function relativeLikelihood(actual, predict, stdDev) {
    if (stdDev <= 0)
        return actual === predict ? 1 : 0;
    const z = (actual - predict) / stdDev;
    return Math.exp(-0.5 * z * z); // строго от 0 до 1, в пике = 1
}
function buildTable(olympiads) {
    const allNames = olympiads.flatMap(o => o.results.map(r => r.name));
    const names = [...new Set(allNames)];
    const results = Object.fromEntries(names.map(name => [name, 1]));
    const epochs = 100000;
    const rate = 1;
    const newOlympiads = olympiads.map(o => ({ ...o, results: o.results.sort((a, b) => b.score - a.score), difficulty: 0.5, sum: 0, sum2: 0, sumAura: 0, denom: 0, n: 0 }));
    const bayesRate = 1;
    const achievementList = {};
    //const priorRate = 1
    //const defWeight = (allNames.length / names.length) * bayesRate
    let sumError = 0;
    let lastError = Infinity;
    let olympiadVectors = [];
    let partVectors = {};
    for (let epoch = 0; epoch < epochs; epoch++) {
        olympiadVectors = [];
        partVectors;
        sumError = 0;
        let i = 0;
        for (let olympiad of newOlympiads) {
            //const olympiad = newOlympiads[j]
            //const participants = olympiad.results.map(r => ({name: r.name, aura: results[r.name], score: r.score}))
            let sum = (epoch === 0) ? 0 : olympiad.sum;
            let sum2 = (epoch === 0) ? 0 : olympiad.sum2;
            let sumAura = 0;
            const N = olympiad.results.length;
            //const auras = []
            for (let participant of olympiad.results) {
                sumAura += results[participant.name];
                //auras.push(results[participant.name]!)
            }
            if (epoch === 0) {
                for (let participant of olympiad.results) {
                    //const participant = participants[k]
                    sum += participant.score;
                    sum2 += participant.score ** 2;
                    //sumAura += participant.aura
                }
                olympiad.sum = sum;
                olympiad.sum2 = sum2;
                olympiad.n = N;
                olympiad.denom = (sum + Math.sqrt(N * sum2 - (sum ** 2)));
            }
            //const fairness = pearsonCorrelation(olympiad.results, auras)
            //olympiad.fairness = fairness
            olympiad.sumAura = sumAura;
            const difficulty = (N * sum) / (sumAura * olympiad.denom);
            const error = difficulty - olympiad.difficulty;
            sumError += error * error;
            //olympiad.difficulty += error * rate
            olympiadVectors[i] = error * rate;
            i++;
        }
        for (let name in results) {
            let aura = results[name];
            achievementList[name] ??= newOlympiads.map(o => ({ olympiad: o, score: o.results.find(r => r.name === name)?.score })).filter(o => o.score !== null && o.score !== undefined);
            const achievements = achievementList[name];
            let sumAura = 0;
            let sumWeights = 0;
            for (let achievement of achievements) {
                //const sum = achievement.sum
                //const sum2 = achievement.sum2
                const N = achievement.olympiad.n;
                const difficulty = achievement.olympiad.difficulty;
                const score = achievement.score;
                //const sum = achievement.olympiad.sum!
                //const sum2 = achievement.olympiad.sum2!
                const currentAura = (N * score) / (difficulty * achievement.olympiad.denom);
                //const stdDev = Math.sqrt(N * sum2 - sum * sum) / N
                //const predict = (aura * difficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2)))) / N
                //const currentWeight = (achievement.olympiad.sumAura - aura!) / (achievement.olympiad.n! - 1)
                const currentWeight = ((achievement.olympiad.sumAura - aura) / (achievement.olympiad.n - 1)); //((achievement.olympiad.sumAura - aura!) / (achievement.olympiad.n! - 1))
                sumAura += Math.log1p(currentAura) * currentWeight;
                sumWeights += currentWeight;
            }
            //const currentAvg = Object.values(results).reduce((a, b) => a + b, 0) / names.length
            //const currentDev = Math.sqrt(Object.values(results).reduce((a, b) => a + (b - currentAvg) ** 2, 0) / names.length)
            // const avgAura = (sumAura + (currentAvg - currentDev * priorRate) * defWeight) / (achievements.length + defWeight)
            //const avgAura = sumAura / (sumWeights + (allNames.length / olympiads.length - 1) * bayesRate)
            const avgAura = Math.expm1(sumAura / (sumWeights + 1 * bayesRate));
            const error = avgAura - aura;
            sumError += error * error;
            //results[name]! += error * rate
            partVectors[name] = error * rate;
        }
        Object.entries(partVectors).forEach(([p, s]) => {
            results[p] += s;
        });
        olympiadVectors.forEach((s, o) => {
            newOlympiads[o].difficulty += s;
        });
        const avgAura = Object.values(results).reduce((a, b) => a + b, 0) / names.length;
        for (let name in results) {
            results[name] /= avgAura;
        }
        if (Math.abs(sumError - lastError) < 1e-16) {
            //console.log(sumError)
            break;
        }
        lastError = sumError;
    }
    let avgDiff = 0;
    for (let olympiad of newOlympiads) {
        const participants = olympiad.results.map(r => ({ name: r.name, aura: results[r.name], score: r.score }));
        const sum = olympiad.sum;
        const sum2 = olympiad.sum2;
        const N = olympiad.n;
        const sumAura = participants.reduce((a, b) => a + b.aura, 0);
        const difficulty = (N * sum) / (sumAura * (sum + Math.sqrt(N * sum2 - (sum ** 2))));
        //olympiad.difficulty = Math.log(difficulty)
        avgDiff += Math.log(difficulty);
    }
    avgDiff /= newOlympiads.length;
    const k = 1;
    return { results: Object.fromEntries(Object.entries(results).sort(([_1, a], [_2, b]) => b - a)), olympiads: Object.fromEntries(newOlympiads.map(o => [o.name, { results: o.results, sum: o.sum, sum2: o.sum2, rawDifficulty: o.difficulty, difficulty: 1 / (1 + Math.exp((Math.log(o.difficulty) - avgDiff) * k)) }]).sort(([_1, a], [_2, b]) => (b.difficulty) - a.difficulty)) };
}
const olympiads = [
    {
        name: "Мини олимпиада (41)",
        results: [
            { name: "Зубко Анна", score: 29 },
            { name: "Числов Дмитрий", score: 29 },
            { name: "Жабко Никита", score: 28 },
            { name: "Гарбачёнок Ярослав", score: 26 },
            { name: "Вороненко Олег", score: 24 },
            { name: "Мурзин Григорий", score: 23 },
            { name: "Маркевич Андрей", score: 22 },
            { name: "Шевцов Михаил", score: 21 },
            { name: "Дорошко Павел", score: 21 },
            { name: "Шулейко Георгий", score: 21 },
            { name: "Шалевич Кирилл", score: 21 },
            { name: "Долгий Алексей", score: 15 },
            { name: "Власова Диана", score: 14 },
        ]
    },
    {
        name: "Школьная (41)",
        results: [
            { name: "Маркевич Андрей", score: 22 },
            { name: "Шулейко Георгий", score: 18 },
            { name: "Савенков Мирон", score: 17 },
            { name: "Мурзин Григорий", score: 15 },
            { name: "Шевцов Михаил", score: 13 },
            { name: "Числов Дмитрий", score: 9 },
            { name: "Власова Диана", score: 8 },
            { name: "Жабко Никита", score: 8 },
            { name: "Дорошко Павел", score: 7 },
            { name: "Зубко Анна", score: 7 },
            { name: "Вороненко Олег", score: 7 },
            { name: "Пашкевич Тимофей", score: 3 },
            { name: "Канивец Алексей", score: 3 },
            { name: "Афоненко Артём", score: 1 },
            { name: "Гарбачёнок Ярослав", score: 1 },
            { name: "Шарапа Илья", score: 1 },
            { name: "Козлова Ксения", score: 1 },
            { name: "Кондратенко Григорий", score: 0 },
            { name: "Бинцарович Фёдор", score: 0 },
            { name: "Астрашевская Варвара", score: 0 },
            { name: "Шалевич Кирилл", score: 0 },
            { name: "Луценко Максим", score: 0 },
            { name: "Долгий Алексей", score: 0 },
            { name: "Бункевич Владислав", score: 0 },
            { name: "Семёнов Георгий", score: 0 },
            { name: "Рапинчук Константин", score: 0 },
        ]
    },
    // {
    //     name: "Соц опрос",
    //     results: [
    //         { name: "Числов Дмитрий", score: 5.6 },
    //         { name: "Маслюков Артём", score: 5.333333 },
    //         { name: "Савенков Мирон", score: 5.2 },
    //         { name: "Зубко Анна", score: 4.866667 },
    //         { name: "Маркевич Андрей", score: 4.8 },
    //         { name: "Мурзин Григорий", score: 4.733333 },
    //         { name: "Артюгин Михаил", score: 4.666667 },
    //         { name: "Шутро Никита", score: 4.333333 },
    //         { name: "Шамов Иван", score: 4.333333 },
    //         { name: "Шевцов Михаил", score: 4.266667 },
    //         { name: "Вороненко Олег", score: 4.266667 },
    //         { name: "Злобин Андрей", score: 4.25 },
    //         { name: "Мороз Захар", score: 4.166667 },
    //         { name: "Шулейко Георгий", score: 4 },
    //         { name: "Кивейша Назар", score: 3.916667 },
    //         { name: "Жабко Никита", score: 3.866667 },
    //         { name: "Анцух Кирилл", score: 3.666667 },
    //         { name: "Лужанский Тимур", score: 3.416667 },
    //         { name: "Долгий Алексей", score: 3.3 },
    //         { name: "Якута Нина", score: 3.166667 },
    //         { name: "Дорошко Павел", score: 3 },
    //         { name: "Воронович Фёдор", score: 3 },
    //         { name: "Луценко Максим", score: 2.933333 },
    //         { name: "Кохова Таисия", score: 2.916667 },
    //         { name: "Шарапа Илья", score: 2.6 },
    //         { name: "Немченко Вадим", score: 2.416667 },
    //         { name: "Верешня Илья", score: 2.416667 },
    //         { name: "Шалевич Кирилл", score: 2.266667 },
    //         { name: "Власова Диана", score: 2.2 },
    //     ]
    // },
    {
        name: "Школьная (50)",
        results: [
            { name: "Маслюков Артём", score: 30 },
            { name: "Злобин Андрей", score: 30 },
            { name: "Шамов Иван", score: 30 },
            { name: "Кивейша Назар", score: 30 },
            { name: "Кохова Таисия", score: 30 },
            { name: "Якута Нина", score: 30 },
            { name: "Верешня Илья", score: 30 },
            { name: "Немченко Вадим", score: 30 },
            { name: "Артюгин Михаил", score: 29 },
            { name: "Воронович Фёдор", score: 27 }
        ]
    },
    {
        name: "Тургор базовый",
        results: [
            { name: "Числов Дмитрий", score: 14 },
            { name: "Маслюков Артём", score: 13 },
            { name: "Жабко Никита", score: 12 },
            { name: "Шулейко Георгий", score: 11 },
            { name: "Шутро Альберт", score: 11 },
            { name: "Авласенко Елена", score: 10.5 },
            { name: "Рудковская Антонина", score: 10 },
            { name: "Примеров Илья", score: 10 },
            { name: "Горнейчук Тимофей", score: 10 },
            { name: "Зубко Анна", score: 10 },
            { name: "Курмашов Павел", score: 10 },
            { name: "Мурзин Григорий", score: 10 },
            { name: "Шевцов Михаил", score: 10 },
            { name: "Макаренко София", score: 9.5 },
            { name: "Шимчик Эллина", score: 9.5 },
            { name: "Дубровский Алексей", score: 9 },
            { name: "Савенков Мирон", score: 9 },
            { name: "Верешня Илья", score: 8.5 },
            { name: "Мороз Захар", score: 8.5 },
            { name: "Бондарук Макар", score: 8 },
            { name: "Лужанский Тимур", score: 7.5 },
            { name: "Сиводедов Андрей", score: 7 },
            { name: "Маркевич Андрей", score: 7 },
            { name: "Чудиловская София", score: 6.5 },
            { name: "Анцух Кирилл", score: 6.5 },
            { name: "Сырицын Сёмен", score: 6 },
            { name: "Морозов Данила", score: 5.5 },
            { name: "Лужанский Тимур", score: 5.5 },
            { name: "Шамов Иван", score: 5.5 },
            { name: "Артюгин Михаил", score: 5 },
            { name: "Шунин Тимофей", score: 5 },
            { name: "Воскресенская Алина", score: 4.5 },
            { name: "Далейчик Мария", score: 4.5 },
            { name: "Ефимчик Варвара", score: 4.5 },
            { name: "Молчан Артемий", score: 4.5 },
            { name: "Тарнавский Савелий", score: 4.5 },
            { name: "Долгий Алексей", score: 4 },
            { name: "Кишкурно Валерия", score: 4 },
            { name: "Кушнеров Пётр", score: 4 },
            { name: "Лещенко Григорий", score: 4 },
            { name: "Царикевич Лада", score: 4 },
            { name: "Шарапа Илья", score: 4 },
            { name: "Якута Нина", score: 4 },
            { name: "Варвашеня Александр", score: 4 },
            { name: "Луценко Максим", score: 4 },
            { name: "Метелица Вячеслав", score: 4 },
            { name: "Моторная Мария", score: 4 },
            { name: "Филиппов Алексей", score: 4 },
            { name: "Чернухо Евгений", score: 4 },
            { name: "Щербич Николай", score: 4 },
            { name: "Лавда Денис", score: 3.5 },
            { name: "Астрашевская Варвара", score: 3.5 },
            { name: "Зубик Арсений", score: 3.5 },
            { name: "Карелый Павел", score: 3.5 },
            { name: "Чиж Дарьяна", score: 3.5 },
            { name: "Астапкович Егор", score: 3 },
            { name: "Бубнов Михаил", score: 3 },
            { name: "Гарбачёнок Ярослав", score: 3 },
            { name: "Кохова Таисия", score: 3 },
            { name: "Ломако Татьяна", score: 3 },
            { name: "Макась Алина", score: 3 },
            { name: "Немченко Вадим", score: 3 },
            { name: "Пашкевич Тимофей", score: 3 },
            { name: "Плониш Ян", score: 3 },
            { name: "Старовойтов Андрей", score: 3 },
            { name: "Урбан Виктория", score: 3 },
            { name: "Чурбанова Анастасия", score: 3 },
            { name: "Шабанина София", score: 3 },
            { name: "Игнатович  Матвей", score: 2.5 },
            { name: "Дремлюк Стефания", score: 2.5 },
            { name: "Живицкая Виктория", score: 2.5 },
            { name: "Кириллова Майя", score: 2.5 },
            { name: "Козлова Ксения", score: 2.5 },
            { name: "Кондратенко Григорий", score: 2.5 },
            { name: "Озлов Николай", score: 2.5 },
            { name: "Самардак Кристина", score: 2.5 },
            { name: "Трус Артемий", score: 2.5 },
            { name: "Якович Валерия", score: 2.5 },
            { name: "Расолько Ян", score: 2 },
            { name: "Чуприс Марьян", score: 2 },
            { name: "Вертинская Милана", score: 2 },
            { name: "Власова Диана", score: 2 },
            { name: "Воронович Федор", score: 2 },
            { name: "Герасимович Елизавета", score: 2 },
            { name: "Герасимович Максим", score: 2 },
            { name: "Губаревич Кира", score: 2 },
            { name: "Журавлева Ангелина", score: 2 },
            { name: "Кайдак Михаил", score: 2 },
            { name: "Книга Данила", score: 2 },
            { name: "Неровный Алексей", score: 2 },
            { name: "Рытик Яна", score: 2 },
            { name: "Шевченко Николай", score: 2 },
            { name: "Артемчик Андрей", score: 1.5 },
            { name: "Афоненко Артём", score: 1.5 },
            { name: "Волкова Мария", score: 1.5 },
            { name: "Довнар Ева", score: 1.5 },
            { name: "Кривоносова Эмилия", score: 1.5 },
            { name: "Лущик Егор", score: 1.5 },
            { name: "Малашко Михаил", score: 1.5 },
            { name: "Петровский Глеб", score: 1.5 },
            { name: "Пиляк Андрей", score: 1.5 },
            { name: "Протченко Арсений", score: 1.5 },
            { name: "Пытель Полина", score: 1.5 },
            { name: "Рапинчук Констанин", score: 1.5 },
            { name: "Урванцов Матвей", score: 1.5 },
            { name: "Чаплюк Андрей", score: 1.5 },
            { name: "Шмыго Елизавета", score: 1.5 },
            { name: "Евменчик Артём", score: 1 },
            { name: "Ермак Ольга", score: 1 },
            { name: "Кивейша Назар", score: 1 },
            { name: "Корсак Марта", score: 1 },
            { name: "Кузьменкова Диана", score: 1 },
            { name: "Маковская Анна", score: 1 },
            { name: "Мигдалева Доминика", score: 1 },
            { name: "Панкова Ника", score: 1 },
            { name: "Питиримова Мария", score: 1 },
            { name: "Погонин Михаил", score: 1 },
            { name: "Пунгин Роман", score: 1 },
            { name: "Рамалова Софья", score: 1 },
            { name: "Ротько Алина", score: 1 },
            { name: "Рудинский Арсений", score: 1 },
            { name: "Савицкий Николай", score: 1 },
            { name: "Сикорская Елизавета", score: 1 },
            { name: "Телепун Екатерина", score: 1 },
            { name: "Фридрих Федор", score: 1 },
            { name: "Хадаркевич Михаил", score: 1 },
            { name: "Хрол Кирилл", score: 1 },
            { name: "Авдейчик Варвара", score: 0.5 },
            { name: "Балакина Валерия", score: 0.5 },
            { name: "Вишневская Злата", score: 0.5 },
            { name: "Воробьева Александра", score: 0.5 },
            { name: "Горин Андрей", score: 0.5 },
            { name: "Дорошко Павел", score: 0.5 },
            { name: "Жерносек Андрей", score: 0.5 },
            { name: "Климко Евгений", score: 0.5 },
            { name: "Кошель Надежда", score: 0.5 },
            { name: "Лапицкая Мария", score: 0.5 },
            { name: "Ляховец Михаил", score: 0.5 },
            { name: "Малашук Диана", score: 0.5 },
            { name: "Попельская Анастасия", score: 0.5 },
            { name: "Радыно Кирилл", score: 0.5 },
            { name: "Стрельцов Алексей", score: 0.5 },
            { name: "Шашко Филипп", score: 0.5 },
            { name: "Шурко Тимофей", score: 0.5 },
            { name: "Адащик Анна", score: 0 },
            { name: "Бирюкова Кира", score: 0 },
            { name: "Бойко Светлана", score: 0 },
            { name: "Гаврилюк Ричард", score: 0 },
            { name: "Голубева Василина", score: 0 },
            { name: "Груша Матвей", score: 0 },
            { name: "Дегтярёв Елисей", score: 0 },
            { name: "Дубовская Эвелина", score: 0 },
            { name: "Ефимова Евгения", score: 0 },
            { name: "Заводов Платон", score: 0 },
            { name: "Залковский Михаил", score: 0 },
            { name: "Капитан Роман", score: 0 },
            { name: "Кедо Алиса", score: 0 },
            { name: "Кисель Виталий", score: 0 },
            { name: "Курленя Тимофей", score: 0 },
            { name: "Латышева Софья", score: 0 },
            { name: "Лисицкий Егор", score: 0 },
            { name: "Логвинов Аким", score: 0 },
            { name: "Манюк Снежана", score: 0 },
            { name: "Маренков Тимофей", score: 0 },
            { name: "Олешкевич Константин", score: 0 },
            { name: "Паладий София", score: 0 },
            { name: "Пархамович Анна", score: 0 },
            { name: "Сайко Захар", score: 0 },
            { name: "Самарин Сергей", score: 0 },
            { name: "Трибуть Александр", score: 0 },
            { name: "Устинович Ружана", score: 0 },
            { name: "Хабибулинна Анастасия", score: 0 },
            { name: "Шилин Максим", score: 0 }
        ]
    },
    {
        name: "Интернет-олимпиада (очный этап)",
        results: [
            { name: "Зубко Анна", score: 28 },
            { name: "Маслюков Артём", score: 21 },
            { name: "Кивейша Назар", score: 20 },
            { name: "Анцух Кирилл", score: 19 },
            { name: "Макаренко София", score: 19 },
            { name: "Артюгин Михаил", score: 18 },
            { name: "Шамов Иван", score: 17 },
            { name: "Кохова Таисия", score: 16 },
            { name: "Авласенко Елена", score: 15 },
            { name: "Данилов Тимур", score: 14 },
            { name: "Злобин Андрей", score: 14 },
            { name: "Мороз Захар", score: 14 },
            { name: "Кожемяко Диана", score: 13 },
            { name: "Царикевич Лада", score: 9 }
        ]
    },
    {
        name: "Тургор сложный",
        results: [
            { name: "Шутро Альберт", score: 24 },
            { name: "Маслюков Артём", score: 12 },
            { name: "Курмашов Павел", score: 10 },
            { name: "Воскресенская Алина", score: 9.5 },
            { name: "Усенко Анастасия", score: 8.5 },
            { name: "Авласенко Елена", score: 8 },
            { name: "Бурко Тимофей", score: 7.5 },
            { name: "Рудковская Антонина", score: 7 },
            { name: "Чернухо Евгений", score: 5 },
            { name: "Шевцов Михаил", score: 5 },
            { name: "Чуприс Марьян", score: 4 },
            { name: "Зубко Анна", score: 3 },
            { name: "Кивейша Назар", score: 3 },
            { name: "Ротько Алина", score: 3 },
            { name: "Щербич Николай", score: 3 },
            { name: "Жуковская Ксения", score: 2.5 },
            { name: "Кульбаев Марк", score: 2 },
            { name: "Морозов Данила", score: 2 },
            { name: "Савенков Мирон", score: 2 },
            { name: "Гуреев Ростислав", score: 1.5 },
            { name: "Абрамова Юлия", score: 1 },
            { name: "Азарькова Мария", score: 1 },
            { name: "Анцух Кирилл", score: 1 },
            { name: "Астрашевская Варвара", score: 1 },
            { name: "Дубровский Алексей", score: 1 },
            { name: "Злобин Андрей", score: 1 },
            { name: "Зубик Арсений", score: 1 },
            { name: "Карелый Павел", score: 1 },
            { name: "Лавда Денис", score: 1 },
            { name: "Макаренко София", score: 1 },
            { name: "Шимчик Эллина", score: 1 },
            { name: "Шулейко Георгий", score: 1 },
            { name: "Голица Константин", score: 0.5 },
            { name: "Жабко Никита", score: 0.5 },
            { name: "Кохова Таисия", score: 0.5 },
            { name: "Кузьменкова Диана", score: 0.5 },
            { name: "Мехтиев Тимур", score: 0.5 },
            { name: "Чиж Дарьяна", score: 0.5 },
            { name: "Шкут Виктория", score: 0.5 },
            { name: "Авдейчик Варвара", score: 0 },
            { name: "Адащик Анна", score: 0 },
            { name: "Артемьев Мирон", score: 0 },
            { name: "Артюгин Михаил", score: 0 },
            { name: "Астапкович Егор", score: 0 },
            { name: "Афоненко Артём", score: 0 },
            { name: "Бакунович Тимофей", score: 0 },
            { name: "Балакина Валерия", score: 0 },
            { name: "Бубнов Михаил", score: 0 },
            { name: "Булдаков Михаил", score: 0 },
            { name: "Варвашеня Александра", score: 0 },
            { name: "Верешко Илья", score: 0 },
            { name: "Вершинская Милана", score: 0 },
            { name: "Власова Диана", score: 0 },
            { name: "Волкова Мария", score: 0 },
            { name: "Волотович Константин", score: 0 },
            { name: "Воронович Фёдор", score: 0 },
            { name: "Горбачёнок Ярослав", score: 0 },
            { name: "Горин Андрей", score: 0 },
            { name: "Горнейчук Тимофей", score: 0 },
            { name: "Груша Матвей", score: 0 },
            { name: "Губаревич Кира", score: 0 },
            { name: "Дегтярев Елисей", score: 0 },
            { name: "Долгий Алексей", score: 0 },
            { name: "Дорошенко Олег", score: 0 },
            { name: "Ермак Ольга", score: 0 },
            { name: "Ефимчик Варвара", score: 0 },
            { name: "Жёлтикова Анастасия", score: 0 },
            { name: "Жерносек Андрей", score: 0 },
            { name: "Игнатович Матвей", score: 0 },
            { name: "Кайдак Михаил", score: 0 },
            { name: "Козлова Алена", score: 0 },
            { name: "Козлова Ксения", score: 0 },
            { name: "Колтун Милана", score: 0 },
            { name: "Кондратенко Григорий", score: 0 },
            { name: "Кондратеня Дмитрий", score: 0 },
            { name: "Кривоносова Дарья", score: 0 },
            { name: "Кукарчик Кира", score: 0 },
            { name: "Кулага Юрий", score: 0 },
            { name: "Курило Арина", score: 0 },
            { name: "Ласицкий Илья", score: 0 },
            { name: "Логвинов Аким", score: 0 },
            { name: "Ломако Татьяна", score: 0 },
            { name: "Лужанский Тимур", score: 0 },
            { name: "Лущик Егор", score: 0 },
            { name: "Маркевич Андрей", score: 0 },
            { name: "Мезинова Яна", score: 0 },
            { name: "Минченкова Арина", score: 0 },
            { name: "Мороз Захар", score: 0 },
            { name: "Моторная Мария", score: 0 },
            { name: "Немченко Вадим", score: 0 },
            { name: "нет ФИО, тел.8029***3896", score: 0 },
            { name: "нет ФИО, тел.8029***6948", score: 0 },
            { name: "Пашкевич Тимофей", score: 0 },
            { name: "Пиляк Андрей", score: 0 },
            { name: "Пленин Иван", score: 0 },
            { name: "Плониш Ян", score: 0 },
            { name: "Погонин Михаил", score: 0 },
            { name: "Примеров Илья", score: 0 },
            { name: "Рабушко Варвара", score: 0 },
            { name: "Разумейчик Петр", score: 0 },
            { name: "Рудинский Арсений", score: 0 },
            { name: "Рудый Даниил", score: 0 },
            { name: "Рытик Яна", score: 0 },
            { name: "Сазонова Полина", score: 0 },
            { name: "Сечко Арсений", score: 0 },
            { name: "Сиводедов Андрей", score: 0 },
            { name: "Сикорская Елизавета", score: 0 },
            { name: "Силивончик Евгений", score: 0 },
            { name: "Стрельцов Алексей", score: 0 },
            { name: "Суша Виолетта", score: 0 },
            { name: "Тарасевич Иван", score: 0 },
            { name: "Тарнавский Савелий", score: 0 },
            { name: "Телепун Екатерина", score: 0 },
            { name: "Тонкий Тимур", score: 0 },
            { name: "Трибуть Александр", score: 0 },
            { name: "Хадаркевич Михаил", score: 0 },
            { name: "Хрол Кирилл", score: 0 },
            { name: "Цывинская Варвара", score: 0 },
            { name: "Чрванцев Матвей", score: 0 },
            { name: "Чудиловская София", score: 0 },
            { name: "Шаврук Вера", score: 0 },
            { name: "Шамов Иван", score: 0 },
            { name: "Шашко Филипп", score: 0 },
            { name: "Шевченко Николай", score: 0 },
            { name: "Шингирей Тимур", score: 0 },
            { name: "Шмыга Елизавета", score: 0 },
            { name: "Шунин Тимофей", score: 0 },
            { name: "Якута Нина", score: 0 },
            { name: "Янович Валерия", score: 0 }
        ]
    },
    {
        name: "Район",
        results: [
            { name: "Шутро Альберт", score: 49 },
            { name: "Кивейша Назар", score: 49 },
            { name: "Зубко Анна", score: 46 },
            { name: "Макаренко София", score: 45 },
            { name: "Вороненко Олег", score: 44 },
            { name: "Дорошко Павел", score: 42 },
            { name: "Шалевич Кирилл", score: 42 },
            { name: "Злобин Андрей", score: 42 },
            { name: "Числов Дмитрий", score: 41 },
            { name: "Маркевич Андрей", score: 40 },
            { name: "Жабко Никита", score: 39 },
            { name: "Шевцов Михаил", score: 38 },
            { name: "Мурзин Григорий", score: 37 },
            { name: "Верешня Илья", score: 37 },
            { name: "Долгий Алексей", score: 35 },
            { name: "Лужанский Тимур", score: 35 },
            { name: "Шарапа Илья", score: 33 },
            { name: "Шамов Иван", score: 33 },
            { name: "Царикевич Лада", score: 32 },
            { name: "Шулейко Георгий", score: 30 },
            { name: "Якута Нина", score: 30 },
            { name: "Артюгин Михаил", score: 28 },
            { name: "Мороз Захар", score: 27 },
            { name: "Маслюков Артём", score: 27 },
            { name: "Шашко Филипп", score: 25 },
            { name: "Плониш Ян", score: 22 },
            { name: "Кайдак Михаил", score: 17 },
            { name: "Луценко Максим", score: 11 },
        ]
    }
];
export const res = buildTable(olympiads);
//# sourceMappingURL=calculate.js.map