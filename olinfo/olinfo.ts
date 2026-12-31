import { res as cache } from "../calculate.js";

const params = new URLSearchParams(window.location.search)
const name = params.get('name')
const olympiads = cache.olympiads!
const olympiad = olympiads[name ?? -1]

const back = document.getElementById('back')!
const home = document.getElementById('home')!

const backHandler = () => {
    const rootUrl = new URL('/', window.location.origin);
    window.location.href = rootUrl.href;
}

home.onclick = backHandler
back.onclick = () => {
    window.history.back()
}
if (name === null || name === undefined || olympiad === undefined) {
    backHandler()
} else {
    function reSoftplus(y: number) {
        return Math.log(Math.expm1(y))
        //return Math.log(y) / 0.1
    }
    document.title = name
    const nameEl = document.getElementById('name')!
    nameEl.innerHTML = `${name}${olympiad.actual ? '' : '<span class="info"> Учитывается слабее</span>'}`
    const apsEl = document.getElementById('aps')!
    const difficultyEl = document.getElementById('difficulty')!
    difficultyEl.textContent = `Сложность: ${(olympiad.displayDifficulty * 100).toFixed(0)}%`
    const N = (olympiad.results! as []).length
    const rawDifficulty = olympiad.rawDifficulty!
    const sum = olympiad.sum!
    const sum2 = olympiad.sum2!
    const avgAps = N / (rawDifficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2))));
    const allUsers = Object.entries(cache.results!) as unknown as [string, number][]
    const max = document.getElementById('max')!
    apsEl.textContent = `Мощь/балл: ${(avgAps * 100).toFixed(1)}`
    const body = document.getElementById('body')!
    const results = olympiad.results! as {name: string, score: number}[]
    const users = results.map(r => allUsers.find(u => r.name === u[0]))
    const maxScore = olympiad.maxScore!
    max.textContent = `Макс. балл: ${maxScore}`
    const predicts = users.map(u => {
        const aura = u![1]
        //const zScore = aura * rawDifficulty 
        const score = (aura * rawDifficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2)))) / N
        //const z1 = reSoftplus(zScore)
        //const score = (sum + z1 * Math.sqrt(N * sum2 - (sum ** 2))) / N
        return Math.round(score)
    })
    const totalResults = results.map((r, i) => ({...r, name: users[i]![0], aura: users[i]![1], predict: predicts[i]}))
    // const achievements = entries.map(e => ({name: e[0], place: (e[1] as {results: []}).results.findIndex(r => (r as {name: string}).name === name), n: (e[1] as {results: []}).results.length, difficulty: (e[1] as {difficulty: number}).difficulty, rawDifficulty: (e[1] as {rawDifficulty: number}).rawDifficulty, sum: (e[1] as {sum: number}).sum, sum2: (e[1] as {sum2: number}).sum2})).filter(e => e.place !== -1)
    // const predicts = achievements.map(a => {
    //     const difficulty = a.rawDifficulty
    //     console.log(difficulty)
    //     const N = a.n
    //     const sum = a.sum
    //     const sum2 = a.sum2
    //     const score = (user * difficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2)))) / N
    //     return Math.round(score)
    // })
    // const scores = achievements.map(a => {
    //     const olympiad = entries.find(o => o[0] === a.name)![1]
    //     return ((olympiad as {results: []}).results[a.place]! as {score: number}).score
    // })
    // const totalAchievements = achievements.map((a, i) => ({...a, predict: predicts[i]!, score: scores[i]!})).sort((a, b) => {
    //     const aCalc = (a.n * a.score) / (a.rawDifficulty * (a.sum + Math.sqrt(a.n * a.sum2 - (a.sum ** 2))))
    //     const bCalc = (b.n * b.score) / (b.rawDifficulty * (b.sum + Math.sqrt(b.n * b.sum2 - (b.sum ** 2))))
    //     return bCalc - aCalc
    // })
    const allNames: string[] = []
    body!.innerHTML = totalResults.map((r, i) => {
        const predict = Math.min(r.predict!, maxScore)
        const score = r.score!
        const diff = score - predict
        allNames.push(r.name!)
        return `
            <tr class="user ${(Math.round(r.aura as number * 100) === 0 && score === 0) ? 'invisible' : ''} ${diff as number > 0 ? 'green' : (diff === 0 ? 'yellow' : 'red')}">
                <td>${i + 1}</td>
                <td>${r.name!}</td>
                <td>${score}</td>
                <td>${predict}</td>
                <td>${Math.round(r.aura as number * 100)}</td>
            </tr>
            `
    }).join('\n')
    const userEls = Array.from(document.getElementsByClassName('user')) as HTMLDivElement[]
    userEls.forEach((u, i) => {
        const url = new URL('/usinfo/', window.location.origin)
        if (totalResults[i] === undefined) {
            return
        }
        url.searchParams.set('name', totalResults[i].name)
        const href = url.href
        u.onclick = () => {
            window.location.href = href
        }
    })
    
    const search = document.getElementById('search')! as HTMLInputElement

    let searched: (HTMLDivElement | undefined)[] = []

    const searchHandler = (value: string) => {
        searched.forEach(s => {
            s!.classList.remove('searched')
        })
        searched = []
        const req = value.toLowerCase().trim()
        if (req === '') {
            return
        }
        const possibleName = allNames.filter(n => n.toLowerCase().includes(req))
        //console.log(possibleName)
        const bestMatch = possibleName[0]
        if (bestMatch === undefined) {
            return
        }
        const index = allNames.indexOf(bestMatch)
        const el = userEls[index]!
        el.scrollIntoView({
            behavior: 'instant',
            block: 'center'
        })
        const els = possibleName.map(n => userEls[allNames.indexOf(n)])
        searched = els
        els.forEach(e => {
            e!.classList.add('searched')
        })
    }
    search.value = ''
    search.oninput = (e) => {
        searchHandler((e.target as HTMLInputElement).value)
    }
    search.onfocus = (e) => {
        searchHandler((e.target as HTMLInputElement).value)
    }
    search.onblur = () => {
        searchHandler('')
    }

    const up = document.getElementById('up')!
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
}

sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`] ??= window.scrollY.toString()

window.scrollTo({
    top: +sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`],
    behavior: 'instant'
})

window.addEventListener('scroll', () => {
    sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`] = window.scrollY.toString()
})
