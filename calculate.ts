// function relativeLikelihood(actual: number, predict: number, stdDev: number): number {
//     if (stdDev <= 0) return actual === predict ? 1 : 0;

//     const z = (actual - predict) / stdDev;
//     return Math.exp(-0.5 * z * z); // строго от 0 до 1, в пике = 1
// }
import { olympiads as ols } from "./database.js"
import type { Olympiad } from "./database.js"

function softplus(x: number) {
    return Math.log(1 + Math.exp(x))
}

function buildTable(olympiads: Olympiad[]) {
    const allNames = olympiads.flatMap(o => o.results.map(r => r.name))
    const names = [...new Set(allNames)]
    const results = Object.fromEntries(names.map(name => [name, 1]))
    const epochs = 1000000
    const rate = 1
    const newOlympiads = olympiads.map(o => ({...o, results: o.results.sort((a, b) => b.score - a.score), newSum: 0, difficulty: 0.5, sum: 0, sum2: 0, displayDifficulty: 0, sumAura: 0, denom: 0, n: 0}))
    const bayesRate = 2
    const achievementList: { [key: string]: any } = {}
    //const priorRate = 1
    //const defWeight = (allNames.length / names.length) * bayesRate
    let sumError = 0
    let lastError = Infinity
    let olympiadVectors: number[] = []
    let partVectors: {[key: string]: number} = {}
    for (let epoch = 0; epoch < epochs; epoch++) {
        olympiadVectors = []
        partVectors = {}
        sumError = 0
        let i = 0
        for (let olympiad of newOlympiads) {
            //const olympiad = newOlympiads[j]
            //const participants = olympiad.results.map(r => ({name: r.name, aura: results[r.name], score: r.score}))
            let sum = (epoch === 0) ? 0 : olympiad.sum
            let sum2 = (epoch === 0) ? 0 : olympiad.sum2
            let sumAura = 0
            const N = olympiad.results.length
            for (let participant of olympiad.results) {
                //const participant = participants[k]
                //sum += participant.score
                //sum2 += participant.score ** 2
                sumAura += results[participant.name]!
            }
            //const auras = []
            // for (let participant of olympiad.results) {
            //     sumAura += results[participant.name]!
            //     //auras.push(results[participant.name]!)
            // }
            if (epoch === 0) {
                for (let participant of olympiad.results) {
                    //const participant = participants[k]
                    sum += participant.score
                    sum2 += participant.score ** 2
                    //sumAura += results[participant.name]!
                }
                //let newSum = 0
                // for (let participant of olympiad.results) {
                //     const a = results[participant.name]!
                //     //newSum += softplus((N * participant.score - sum) / Math.sqrt(N * sum2 - (sum ** 2)))
                //     sumAura += a
                // }
                //olympiad.newSum = newSum
                olympiad.sum = sum
                olympiad.sum2 = sum2
                olympiad.n = N
                olympiad.denom = (sum + Math.sqrt(N * sum2 - (sum ** 2)))
            }
            //const newSum = olympiad.newSum
            olympiad.sumAura = sumAura
            //olympiad.displayDifficulty = Math.max(1 - (olympiad.denom) / (olympiad.maxScore * sumAura), 0)
            //const fairness = pearsonCorrelation(olympiad.results, auras)
            //olympiad.fairness = fairness
            //const bayesN = bayesRate * allNames.length / olympiads.length
            const difficulty = ((N) * sum) / ((sumAura) * olympiad.denom)
            //const difficulty = newSum / sumAura
            const error = difficulty - olympiad.difficulty
            sumError += error * error
            //olympiad.difficulty += error * rate
            olympiadVectors[i] = error * rate
            i++
        }
        for (let name in results) {
            let aura = results[name]!
            achievementList[name] ??= newOlympiads.map(o => ({olympiad: o, score: o.results.find(r => r.name === name)?.score})).filter(o => o.score !== null && o.score !== undefined)
            const achievements = achievementList[name]
            //const nonActual = achievements.filter((a: {olympiad: {actual: boolean}}) => a.olympiad.actual === true)
            let sumAura = 0
            let sumWeights = 0
            for (let achievement of achievements) {
                // const sum = achievement.olympiad.sum!
                // const sum2 = achievement.olympiad.sum2!
                const N = achievement.olympiad.n!
                const difficulty = achievement.olympiad.difficulty!
                const score = achievement.score!
                //const sum = achievement.olympiad.sum!
                //const sum2 = achievement.olympiad.sum2!
                //const zScore = softplus((N * score - sum) / Math.sqrt(N * sum2 - (sum ** 2)))
                //const currentAura = zScore / difficulty //
                const currentAura = (N * score) / (difficulty * achievement.olympiad.denom!)
                //const stdDev = Math.sqrt(N * sum2 - sum * sum) / N
                //const predict = (aura * difficulty * (sum + Math.sqrt(N * sum2 - (sum ** 2)))) / N
                //const currentWeight = (achievement.olympiad.sumAura - aura!) / (achievement.olympiad.n! - 1)
                const currentWeight = ((achievement.olympiad.sumAura - aura!) / (achievement.olympiad.n! - 1))// * Math.log(achievement.olympiad.n!) //((achievement.olympiad.sumAura - aura!) / (achievement.olympiad.n! - 1))
                if (achievement.olympiad.actual === false) {
                    sumAura += (Math.log1p(aura) * bayesRate + Math.log1p(currentAura) * currentWeight) / (bayesRate + currentWeight) * currentWeight
                    sumWeights += currentWeight
                    continue
                }
                sumAura += Math.log1p(currentAura) * currentWeight
                sumWeights += currentWeight
            }
            //const currentAvg = Object.values(results).reduce((a, b) => a + b, 0) / names.length
            //const currentDev = Math.sqrt(Object.values(results).reduce((a, b) => a + (b - currentAvg) ** 2, 0) / names.length)
            // const avgAura = (sumAura + (currentAvg - currentDev * priorRate) * defWeight) / (achievements.length + defWeight)
            //const avgAura = sumAura / (sumWeights + (allNames.length / olympiads.length - 1) * bayesRate)
            const avgAura = Math.expm1(sumAura / (sumWeights + bayesRate))
            const error = avgAura - aura!
            sumError += error * error
            //results[name]! += error * rate
            partVectors[name] = error * rate
        }
        Object.entries(partVectors).forEach(([p, s]) => {
            results[p]! += s
        })
        olympiadVectors.forEach((s, o) => {
            newOlympiads[o]!.difficulty += s
        })
        const avgAura = (Object.values(results).reduce((a, b) => a + b, 0) / names.length)
        for (let name in results) {
            results[name]! /= avgAura
        }
        if (Math.abs(sumError - lastError) < 1e-16) {
            //console.log(sumError)
            break
        }
        lastError = sumError
    }
    let avgDiff = 0
    for (let olympiad of newOlympiads) {
        const participants = olympiad.results.map(r => ({name: r.name, aura: results[r.name], score: r.score}))
        const sum = olympiad.sum
        const sum2 = olympiad.sum2
        const N = olympiad.n
        const sumAura = participants.reduce((a, b) => a + b.aura!, 0)
        const difficulty = (N * sum) / (sumAura * (sum + Math.sqrt(N * sum2 - (sum ** 2))))
        olympiad.difficulty = difficulty
        olympiad.displayDifficulty = Math.max(1 - (olympiad.denom) / (olympiad.maxScore * sumAura), 0)
        //olympiad.displayDifficulty = Math.max(1 - olympiad.sum / (olympiad.maxScore * sumAura), 0)
        avgDiff += (olympiad.actual ? 1 : 0) * Math.log(difficulty)
    }
    avgDiff /= newOlympiads.filter(o => o.actual === true).length
    const k = 1
    return { results: Object.fromEntries(Object.entries(results).sort(([_1, a], [_2, b]) => b! - a!)), olympiads: Object.fromEntries(newOlympiads.map(o => [o.name, {maxScore: o.maxScore, results: o.results, sum: o.sum, sum2: o.sum2, displayDifficulty: o.displayDifficulty, rawDifficulty: o.difficulty, actual: o.actual, difficulty: 1 / (1 + Math.exp((Math.log(o.difficulty) - avgDiff) * k))}]).sort(([_1, a], [_2, b]) => ((b as {displayDifficulty: number}).displayDifficulty) - ((a as {displayDifficulty: number}).displayDifficulty as number)))}
}

export const res = buildTable(ols)