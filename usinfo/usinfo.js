import { res as cache } from "../calculate.js";
const params = new URLSearchParams(window.location.search);
const name = params.get('name');
const results = cache.results;
const user = results[name ?? -1];
const back = document.getElementById('back');
const home = document.getElementById('home');
const backHandler = () => {
    const rootUrl = new URL('/', window.location.origin);
    window.location.href = rootUrl.href;
};
home.onclick = backHandler;
back.onclick = () => {
    window.history.back();
};
if (name === null || name === undefined || user === undefined) {
    backHandler();
}
else {
    function reSoftplus(y) {
        return Math.log(Math.expm1(y));
        //return Math.log(y) / 0.1
    }
    document.title = name;
    const totalPlace = Object.values(cache.results).indexOf(user) + 1;
    const nameEl = document.getElementById('name');
    nameEl.textContent = `${name} #${totalPlace}`;
    const auraEl = document.getElementById('aura');
    auraEl.textContent = Math.round(user * 100).toString();
    const body = document.getElementById('body');
    const entries = Object.entries(cache.olympiads);
    const achievements = entries.map(e => ({ name: e[0], place: e[1].results.findIndex(r => r.name === name), n: e[1].results.length, displayDifficulty: e[1].displayDifficulty, actual: e[1].actual, rawDifficulty: e[1].rawDifficulty, sum: e[1].sum, sum2: e[1].sum2 })).filter(e => e.place !== -1);
    const scores = achievements.map(a => {
        const olympiad = entries.find(o => o[0] === a.name)[1];
        return [olympiad.results[a.place].score, olympiad.maxScore, olympiad.results.length];
    });
    const predicts = achievements.map(a => {
        const difficulty = a.rawDifficulty;
        const N = a.n;
        const sum = a.sum;
        const sum2 = a.sum2;
        //const zScore = user * difficulty
        const score = (user * difficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2)))) / N;
        // const z1 = reSoftplus(zScore)
        // const score = (sum + z1 * Math.sqrt(N * sum2 - (sum ** 2))) / N
        return Math.round(score);
        //const score = (user * difficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2)))) / N
        //return Math.round(score)
    });
    const totalAchievements = achievements.map((a, i) => ({ ...a, predict: predicts[i], score: scores[i][0], maxScore: scores[i][1], total: scores[i][2] })).sort((a, b) => {
        const aCalc = (a.n * a.score) / (a.rawDifficulty * (a.sum + Math.sqrt(a.n * a.sum2 - (a.sum ** 2))));
        const bCalc = (b.n * b.score) / (b.rawDifficulty * (b.sum + Math.sqrt(b.n * b.sum2 - (b.sum ** 2))));
        return bCalc - aCalc;
    });
    body.innerHTML = totalAchievements.map((a, i) => {
        const predict = Math.min(a.predict, a.maxScore);
        const score = a.score;
        const diff = score - predict;
        return `
            <tr class="olympiad ${diff > 0 ? 'green' : (diff === 0 ? 'yellow' : 'red')}">
                <td>${a.name}${a.actual ? '' : '<span class="info"> Учитывается слабее</span>'}</td>
                <td>${score}/${a.maxScore}</td>
                <td>${predict}</td>
                <td>${a.place + 1}/${a.total}</td>
                <td>${(a.displayDifficulty * 100).toFixed(0)}%</td>
            </tr>
            `;
    }).join('\n');
    const olympiadEls = Array.from(document.getElementsByClassName('olympiad'));
    olympiadEls.forEach((o, i) => {
        const url = new URL('/olinfo/', window.location.origin);
        if (totalAchievements[i] === undefined) {
            return;
        }
        url.searchParams.set('name', totalAchievements[i].name);
        const href = url.href;
        o.onclick = () => {
            window.location.href = href;
        };
    });
}
sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`] ??= window.scrollY.toString();
window.scrollTo({
    top: +sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`],
    behavior: 'instant'
});
window.addEventListener('scroll', () => {
    sessionStorage[`${window.location.pathname}${window.location.search}-scrollY`] = window.scrollY.toString();
});
//# sourceMappingURL=usinfo.js.map