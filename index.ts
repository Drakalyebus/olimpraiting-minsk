import { cache } from "./cache.js"

type Olympiad = {
    name: string
    results: {
        name: string
        score: number
    }[]
}

function buildTable(olympiads: Olympiad[]) {
    const allNames = olympiads.flatMap(o => o.results.map(r => r.name))
    const names = [...new Set(allNames)]
    const results = Object.fromEntries(names.map(name => [name, 1]))
    const epochs = 100000
    const rate = 0.1
    const newOlympiads = olympiads.map(o => ({...o, results: o.results.sort((a, b) => b.score - a.score), difficulty: 0.5, sum: 0, sum2: 0, sumAura: 0, n: 0}))
    const bayesRate = 0
    //const priorRate = 1
    //const defWeight = (allNames.length / names.length) * bayesRate
    for (let epoch = 0; epoch < epochs; epoch++) {
        for (let olympiad of newOlympiads) {
            //const olympiad = newOlympiads[j]
            const participants = olympiad.results.map(r => ({name: r.name, aura: results[r.name], score: r.score}))
            let sum = (epoch === 0) ? 0 : olympiad.sum
            let sum2 = (epoch === 0) ? 0 : olympiad.sum2
            let sumAura = 0
            const N = participants.length
            for (let participant of participants) {
                sumAura += participant.aura!
            }
            if (epoch === 0) {
                for (let participant of participants) {
                    //const participant = participants[k]
                    sum += participant.score
                    sum2 += participant.score ** 2
                    //sumAura += participant.aura
                }
                olympiad.sum = sum
                olympiad.sum2 = sum2
                olympiad.n = N
            }
            olympiad.sumAura = sumAura
            const difficulty = (N * sum) / (sumAura * (sum + Math.sqrt(N * sum2 - (sum ** 2))))
            const error = difficulty - olympiad.difficulty
            olympiad.difficulty += error * rate
        }
        for (let name in results) {
            let aura = results[name]
            const achievements = newOlympiads.map(o => ({...o, score: o.results.find(r => r.name === name)?.score})).filter(o => o.score !== null && o.score !== undefined)
            let sumAura = 0
            let sumWeights = 0
            for (let achievement of achievements) {
                const sum = achievement.sum
                const sum2 = achievement.sum2
                const N = achievement.n
                const difficulty = achievement.difficulty
                const score = achievement.score!
                const currentAura = (N * score) / (difficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2))))
                const currentWeight = achievement.sumAura - aura!
                sumAura += currentAura * currentWeight
                sumWeights += currentWeight
            }
            const currentAvg = Object.values(results).reduce((a, b) => a + b, 0) / names.length
            const currentDev = Math.sqrt(Object.values(results).reduce((a, b) => a + (b - currentAvg) ** 2, 0) / names.length)
            // const avgAura = (sumAura + (currentAvg - currentDev * priorRate) * defWeight) / (achievements.length + defWeight)
            const avgAura = sumAura / (sumWeights + (allNames.length / olympiads.length - 1) * bayesRate)
            const error = avgAura - aura!
            results[name]! += error * rate
        }
        const avgAura = Object.values(results).reduce((a, b) => a + b, 0) / names.length
        for (let name in results) {
            results[name]! /= avgAura
        }
    }
    let avgDiff = 0
    for (let olympiad of newOlympiads) {
        const participants = olympiad.results.map(r => ({name: r.name, aura: results[r.name], score: r.score}))
        const sum = olympiad.sum
        const sum2 = olympiad.sum2
        const N = olympiad.n
        const sumAura = participants.reduce((a, b) => a + b.aura!, 0)
        const difficulty = (N * sum) / (sumAura * (sum + Math.sqrt(N * sum2 - (sum ** 2))))
        //olympiad.difficulty = Math.log(difficulty)
        avgDiff += Math.log(difficulty)
    }
    avgDiff /= newOlympiads.length
    const k = 1
    return { results: Object.fromEntries(Object.entries(results).sort(([_1, a], [_2, b]) => b! - a!)), olympiads: Object.fromEntries(newOlympiads.map(o => [o.name, {results: o.results, sum: o.sum, sum2: o.sum2, rawDifficulty: o.difficulty, difficulty: 1 / (1 + Math.exp((Math.log(o.difficulty) - avgDiff) * k))}]).sort(([_1, a], [_2, b]) => ((b as {difficulty: number}).difficulty) - ((a as {difficulty: number}).difficulty as number)))}
}

const olympiads: Olympiad[] = [
    {
        name: "Мини олимпиада",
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
        name: "Школьная",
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
            { name: "Афаненко Артём", score: 1 },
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
        name: "Тургор базовый",
        results: [
            { name: "Числов Дмитрий", score: 14 },
            { name: "Маслюков Артём", score: 13 },
            { name: "Жабко Никита", score: 12 },
            { name: "Шулейко Георгий", score: 11 },
            { name: "Шутро Альберт", score: 11 },
            { name: "Зубко Анна", score: 10 },
            { name: "Мурзин Григорий", score: 10 },
            { name: "Шевцов Михаил", score: 10 },
            { name: "Макаренко София", score: 9.5 },
            { name: "Савенков Мирон", score: 9 },
            { name: "Мороз Захар", score: 8.5 },
            { name: "Лужанский Тимур", score: 7.5 },
            { name: "Маркевич Андрей", score: 7 },
            { name: "Анцух Кирилл", score: 6.5 },
            { name: "Шамов Иван", score: 5.5 },
            { name: "Артюгин Михаил", score: 5 },
            { name: "Долгий Алексей", score: 4 },
            { name: "Царикевич Лада", score: 4 },
            { name: "Шарапа Илья", score: 4 },
            { name: "Якута Нина", score: 4 },
            { name: "Луценко Максим", score: 4 },
            { name: "Гарбачёнок Ярослав", score: 3 },
            { name: "Кохова Таисия", score: 3 },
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
        { name: "Кожемяко Диана", score: 13 }
    ]
},
    {
        name: "Тургор сложный",
        results: [
            { name: "Шутро Альберт", score: 24 },
            { name: "Маслюков Артём", score: 12 },
            { name: "Шевцов Михаил", score: 5 },
            { name: "Зубко Анна", score: 3 },
            { name: "Кивейша Назар", score: 3 },
            { name: "Савенков Мирон", score: 2 },
            { name: "Анцух Кирилл", score: 1 },
            { name: "Астрашевская Варвара", score: 1 },
            { name: "Дубровский Алексей", score: 1 },
            { name: "Злобин Андрей", score: 1 },
            { name: "Макаренко София", score: 1 },
            { name: "Шулейко Георгий", score: 1 },
            { name: "Жабко Никита", score: 0.5 },
            { name: "Кохова Таисия", score: 0.5 },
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
            { name: "Шарапа Илья", score: 33 },
            { name: "Шамов Иван", score: 33 },
            { name: "Царикевич Лада", score: 32 },
            { name: "Шулейко Георгий", score: 30 },
            { name: "Артюгин Михаил", score: 28 },
            { name: "Мороз Захар", score: 27 },
            { name: "Маслюков Артём", score: 27 },
            { name: "Шашко", score: 25 },
            { name: "Кайдак", score: 17 },
            { name: "Луценко Максим", score: 11 },
        ]
    }
];
//const res = buildTable(olympiads)
//console.log(JSON.stringify(res))

const res = cache

//localStorage.updated ??= 'false'

//const parent = document.getElementById('parent')
const body = document.getElementById('body')
const up = document.getElementById('up')
const entries = Object.entries(res.results)
body!.innerHTML = entries.map(([name, aura], i) => {
    return `
    <tr class="user ${aura as number > 1 ? 'green' : (aura === 1 ? 'yellow' : 'red')}">
        <td>${i + 1}</td>
        <td>${name!}</td>
        <td>${(aura as number * 100).toFixed(2)}</td>
    </tr>
    `
}).join('\n')
const users = Array.from(document.getElementsByClassName('user')) as HTMLDivElement[]
users.forEach((u, i) => {
    const url = new URL('/usinfo/', window.location.href)
    if (entries[i] === undefined) {
        return
    }
    url.searchParams.set('name', entries[i][0])
    const href = url.href
    u.onclick = () => {
        window.location.href = href
    }
})

const body2 = document.getElementById('body2')
const entries2 = Object.entries(res.olympiads)
body2!.innerHTML = entries2.map(([name, info], i) => {
    return `
    <tr class="olympiad">
        <td>${i + 1}</td>
        <td>${name!}</td>
        <td>${((info as {difficulty: number}).difficulty as number * 100).toFixed(0)}%</td>
    </tr>
    `
}).join('\n')
const olympiadEls = Array.from(document.getElementsByClassName('olympiad')) as HTMLDivElement[]
olympiadEls.forEach((o, i) => {
    const url = new URL('/olinfo/', window.location.origin)
    if (entries2[i] === undefined) {
        return
    }
    url.searchParams.set('name', entries2[i][0])
    const href = url.href
    o.onclick = () => {
        window.location.href = href
    }
})

const scrollHandler = () => {
    if (window.scrollY > window.innerHeight) {
        up!.classList.add('visible')
    } else {
        up!.classList.remove('visible')
    }
}

window.onscroll = scrollHandler

const upHandler = () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    })
}

upHandler()

up!.onclick = upHandler

const anchors = Array.from(document.getElementsByClassName('anchor')) as HTMLDivElement[]
const sections = Array.from(document.getElementsByTagName('section')) as HTMLDivElement[]

anchors.forEach((a, i) => {
    a.onclick = () => {
        const section = sections[i]
        //console.log(section)
        if (section === undefined) {
            return
        }
        section.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        })
    }
})

sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`] ??= window.scrollY.toString()

window.scrollTo({
    top: +sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`],
    behavior: 'instant'
})

window.addEventListener('scroll', () => {
    sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`] = window.scrollY.toString()
})