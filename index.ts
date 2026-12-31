import { res } from "./calculate.js"
//console.log(JSON.stringify(res))

//export const res = cache

//localStorage.updated ??= 'false'

//const parent = document.getElementById('parent')
const body = document.getElementById('body')
const up = document.getElementById('up')
const allNames: string[] = []
const entries = Object.entries(res.results)
body!.innerHTML = entries.map(([name, aura], i) => {
    allNames.push(name!)
    return `
    <tr class="user ${Math.round(aura as number * 100) === 0 ? 'invisible': ''} ${Math.round(aura as number * 100) > 100 ? 'green' : (Math.round(aura as number * 100) === 100 ? 'yellow' : 'red')}">
        <td>${i + 1}</td>
        <td>${name!}</td>
        <td>${Math.round(aura as number * 100)}</td>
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
        <td>${name!}${(info as {actual: boolean}).actual ? '' : '<span class="info"> Учитывается слабее</span>'}</td>
        <td>${((info as {displayDifficulty: number}).displayDifficulty as number * 100).toFixed(0)}%</td>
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
    const bestMatch = possibleName[0]
    if (bestMatch === undefined) {
        return
    }
    const index = allNames.indexOf(bestMatch)
    const el = users[index]!
    el.scrollIntoView({
        behavior: 'instant',
        block: 'center'
    })
    const els = possibleName.map(n => users[allNames.indexOf(n)])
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