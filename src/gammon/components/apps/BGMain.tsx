import { ChangeEvent, Fragment, useState } from 'react'
import { DicePip, honsugorokuConf, score, standardConf } from 'tsgammon-core'
import {
    bothCBAutoOperator,
    bothSGAutoOperator,
    redCBAutoOperator,
    redSGAutoOperator,
    whiteCBAutoOperator,
    whiteSGAutoOperator,
} from '../operators/autoOperators'
import {
    bothRSAutoOperator,
    redRSAutoOperator,
    whiteRSAutoOperator,
} from '../operators/RSAutoOperators'
import { defaultPlayersConf, PlayersConf } from '../PlayersConf'
import { Button } from '../uiparts/Button'
import { Buttons } from '../uiparts/Buttons'
import { Dialog } from '../uiparts/Dialog'
import { CubefulMatch, CubefulMatchProps } from './CubefulMatch'

import { BGListener } from 'tsgammon-core/dispatchers/BGListener'
import { CheckerPlayListeners } from 'tsgammon-core/dispatchers/CheckerPlayDispatcher'
import { RollListener } from 'tsgammon-core/dispatchers/RollDispatcher'
import { SingleGameListener } from 'tsgammon-core/dispatchers/SingleGameListener'
import {
    GameSetup,
    GameStatus,
} from 'tsgammon-core/dispatchers/utils/GameSetup'
import { decodePositionID } from 'tsgammon-core/utils/decodePositionID'
import { formatBoard } from 'tsgammon-core/utils/formatBoard'
import { BoardEventHandlers } from '../boards/Board'
import { Cubeless } from './Cubeless'

import './bgMain.css'
import { toPositionID } from 'tsgammon-core/utils/toPositionID'

export type BGMainProps = Partial<
    BGListener &
        RollListener &
        SingleGameListener &
        CheckerPlayListeners &
        BoardEventHandlers
>
const matchChoiceSet = {
    Unlimited: { len: 0 },
    '1pt': { len: 1 },
    '3pt': { len: 3 },
    '5pt': { len: 5 },
    '7pt': { len: 7 },
    '11pt': { len: 11 },
    Cubeless: { len: 0 },
}
type MatchChoice = keyof typeof matchChoiceSet
const matchChoice: MatchChoice[] = [
    'Unlimited',
    '1pt',
    '3pt',
    '5pt',
    '7pt',
    '11pt',
    'Cubeless',
]
const defaultChoice: MatchChoice = '3pt'
const gameConfSet = {
    standard: {
        conf: standardConf,
        name: standardConf.name,
        forceCubeless: false,
    },
    honSugoroku: {
        conf: honsugorokuConf,
        name: honsugorokuConf.name,
        forceCubeless: true,
    },
    nackGammon: {
        conf: {
            ...standardConf,
            name: 'Nackgammon',
            initialPos: [
                0, 2, 2, 0, 0, 0, -4, 0, -3, 0, 0, 0, 4, -4, 0, 0, 0, 3, 0, 4,
                0, 0, 0, -2, -2, 0,
            ],
        },
        name: 'Nackgammon',
        forceCubeless: false,
    },
    hyperGammon: {
        conf: {
            ...standardConf,
            name: 'Hypergammon',
            initialPos: [
                0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
                0, -1, -1, -1, 0,
            ],
        },
        name: 'Hypergammon',
        forceCubeless: false,
    },
}
type RuleLabel = keyof typeof gameConfSet
type PlayMode = 'computer' | 'local' | 'custom'
type BGMainState = BGMainConfState | BGMainPlayState
type _BGMainState = {
    autoOp: { red: boolean; white: boolean }
    playersConf: PlayersConf
    selected: MatchChoice
    score: { redScore: number; whiteScore: number }
    isCrawford: boolean
    recordMoves: boolean
    rule: RuleLabel
    position: {
        positionID: string
        isValid: boolean
        toPlay: 'OPENING' | 'RED' | 'WHITE'
        presetRoll: boolean
        dice1: DicePip
        dice2: DicePip
    }
}

type BGMainConfState = _BGMainState & {
    tag: 'CONF'
}
type BGMainPlayState = _BGMainState & {
    tag: 'PLAY'
    isTerminating: boolean
}
export function BGMain(props: BGMainProps) {
    const { ...exListeners } = props
    const labels = { red: 'Red', white: 'White' }
    const [matchKey, setMatchKey] = useState(0)
    const initialConf: BGMainConfState = {
        tag: 'CONF',
        autoOp: { red: true, white: false },
        playersConf: defaultPlayersConf,
        selected: defaultChoice,
        score: { redScore: 0, whiteScore: 0 },
        isCrawford: false,
        recordMoves: true,
        rule: 'standard',
        position: {
            isValid: true,
            positionID: '',
            toPlay: 'OPENING',
            presetRoll: false,
            dice1: 1,
            dice2: 1,
        },
    }
    const [state, setState] = useState<BGMainState>(initialConf)

    function startGame(conf: BGMainConfState, mode: PlayMode) {
        const quickConf: BGMainConfState =
            mode === 'custom'
                ? conf
                : {
                      ...conf,
                      selected: '3pt',
                      score: { redScore: 0, whiteScore: 0 },
                      isCrawford: false,
                      recordMoves: true,
                      rule: 'standard',
                      position: {
                          ...conf.position,
                          positionID: '',
                          isValid: true,
                          toPlay: 'OPENING',
                          presetRoll: false,
                      },
                      autoOp:
                          mode === 'computer'
                              ? { red: true, white: false }
                              : { red: false, white: false },
                      playersConf:
                          mode === 'computer'
                              ? {
                                    red: { name: 'Computer' },
                                    white: { name: 'You' },
                                }
                              : defaultPlayersConf,
                  }

        setState({
            ...quickConf,
            tag: 'PLAY',
            isTerminating: false,
        })
    }
    function toGameSetup(state: BGMainState): GameSetup {
        const { position } = state
        const absPos =
            state.position.positionID.length === 0
                ? gameConfSet[state.rule].conf.initialPos
                : position.toPlay === 'RED'
                ? decodePositionID(position.positionID).revert().points
                : decodePositionID(position.positionID).points

        if (position.toPlay === 'OPENING') {
            return {
                gameStatus: GameStatus.OPENING,
                absPos,
            }
        }
        if (position.toPlay === 'RED') {
            return position.presetRoll
                ? {
                      gameStatus: GameStatus.INPLAY_RED,
                      absPos,
                      dice1: position.dice1,
                      dice2: position.dice2,
                  }
                : {
                      gameStatus: GameStatus.CUBEACTION_RED,
                      absPos,
                  }
        }
        return position.presetRoll
            ? {
                  gameStatus: GameStatus.INPLAY_WHITE,
                  absPos,
                  dice1: position.dice1,
                  dice2: position.dice2,
              }
            : {
                  gameStatus: GameStatus.CUBEACTION_WHITE,
                  absPos,
              }
    }
    if (state.tag === 'CONF') {
        return (
            <main id="conf" className="landing-shell">
                <section className="landing-copy" aria-labelledby="landing-title">
                    <p className="eyebrow">A pocket-size race around the board</p>
                    <h1 id="landing-title">Bring every checker home.</h1>
                    <p className="landing-intro">
                        Play a clean three-point match against the local
                        computer, or pass the board across the table. No
                        account. No ads. No casino noise.
                    </p>
                    <div className="quick-actions">
                        <Button
                            id="playComputer"
                            className="button-primary"
                            onClick={() => startGame(state, 'computer')}
                        >
                            Play against computer
                        </Button>
                        <Button
                            id="playLocal"
                            className="button-secondary"
                            onClick={() => startGame(state, 'local')}
                        >
                            Two players
                        </Button>
                    </div>
                    <p className="local-note">
                        Runs entirely in this browser. The computer is modest,
                        local, and free.
                    </p>
                </section>

                <aside className="deal-slip" aria-label="Match setup">
                    <p className="slip-number">Match slip / 01</p>
                    <h2>Choose your table.</h2>
                    <div className="checker-motif" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                    </div>
                    <p>
                        Quick play uses standard rules, a three-point match,
                        and automatic move recording.
                    </p>
                    <details className="advanced-settings">
                        <summary>Set up another kind of match</summary>
                        <div className="advanced-content">
                            <fieldset>
                                <legend>Record</legend>
                                {recordMovesConf(state)}
                            </fieldset>
                            <fieldset>
                                <legend>Match length</legend>
                                <div className="choice-grid">
                                    {matchPointConf(state)}
                                </div>
                            </fieldset>
                            <fieldset>
                                <legend>Starting score</legend>
                                <div className="inline-fields">
                                    {matchScoreConf(state)}
                                </div>
                            </fieldset>
                            <fieldset>
                                <legend>Players</legend>
                                <div className="inline-fields player-fields">
                                    {playersConf(state)}
                                </div>
                            </fieldset>
                            <fieldset>
                                <legend>Computer controls</legend>
                                <div className="choice-grid compact">
                                    {autoOpConf(state)}
                                </div>
                            </fieldset>
                            <fieldset>
                                <legend>Rules</legend>
                                <div className="choice-grid">
                                    {gameRuleConf(state)}
                                </div>
                            </fieldset>
                            <fieldset>
                                <legend>Position</legend>
                                <div className="position-settings">
                                    {positionConf(state)}
                                </div>
                            </fieldset>
                            <Button
                                id="startBGMatch"
                                className="button-primary"
                                onClick={() => startGame(state, 'custom')}
                            >
                                Start custom match
                            </Button>
                        </div>
                    </details>
                </aside>
            </main>
        )
    } else {
        const gameSetup: GameSetup = toGameSetup(state)
        const redScore = isNaN(state.score.redScore) ? 0 : state.score.redScore
        const whiteScore = isNaN(state.score.whiteScore)
            ? 0
            : state.score.whiteScore
        const bgMatchProps: CubefulMatchProps = {
            ...exListeners,
            gameConf: {
                ...gameConfSet[state.rule].conf,
                jacobyRule: state.selected === 'Unlimited',
            },
            onEndOfMatch: () => onEndOfMatch(state),
            playersConf: state.playersConf,
            autoOperators: autoOp(state),
            dialog: state.isTerminating ? terminateDialog(state) : undefined,
            matchLength: matchChoiceSet[state.selected].len,
            recordMatch: state.recordMoves,
            gameSetup,
            matchScore: score({ redScore, whiteScore }),
            isCrawford: state.isCrawford ?? false,
        }

        if (state.selected === 'Cubeless') {
            return (
                <div className="play-shell">
                    {gameHeader(state)}
                    <Cubeless {...bgMatchProps} key={matchKey} />
                    {tableOptions(state)}
                </div>
            )
        }
        return (
            <div className="play-shell">
                {gameHeader(state)}
                <CubefulMatch {...bgMatchProps} key={matchKey} />
                {tableOptions(state)}
            </div>
        )
    }

    function gameHeader(state: BGMainPlayState) {
        return (
            <header className="game-header">
                <div>
                    <p className="eyebrow">ProxyGammon table</p>
                    <div className="game-match-label">
                        {state.selected === 'Unlimited'
                            ? 'Unlimited match'
                            : state.selected === 'Cubeless'
                            ? 'Cubeless game'
                            : `${matchChoiceSet[state.selected].len}-point match`}
                    </div>
                </div>
                {!state.isTerminating && (
                    <Button
                        id="term"
                        className="button-quiet"
                        onClick={() => {
                            setState({ ...state, isTerminating: true })
                        }}
                    >
                        New match
                    </Button>
                )}
            </header>
        )
    }

    function tableOptions(state: BGMainPlayState) {
        return (
            <details className="table-options">
                <summary>Table options</summary>
                <div className="choice-grid compact">
                    {autoOpConf(state)}
                </div>
            </details>
        )
    }
    function recordMovesConf(state: BGMainConfState) {
        const id = 'recordMoves'
        return (
            <Fragment>
                <input
                    type="checkbox"
                    id={id}
                    value={id}
                    checked={state.recordMoves}
                    onChange={() => {
                        const nextState = {
                            ...state,
                            recordMoves: !state.recordMoves,
                        }
                        setState(nextState)
                    }}
                />
                <label htmlFor={id}>record moves</label>
            </Fragment>
        )
    }
    function autoOp(state: BGMainState) {
        const conf = state.autoOp
        if (conf.red && conf.white) {
            return {
                cb: bothCBAutoOperator(),
                sg: bothSGAutoOperator(),
                rs: bothRSAutoOperator(),
            }
        }
        if (conf.red) {
            return {
                cb: redCBAutoOperator(),
                sg: redSGAutoOperator(),
                rs: redRSAutoOperator(),
            }
        }
        if (conf.white) {
            return {
                cb: whiteCBAutoOperator(),
                sg: whiteSGAutoOperator(),
                rs: whiteRSAutoOperator(),
            }
        }
        return undefined
    }

    function autoOpConf(state: BGMainState) {
        return (
            <Fragment>
                {checkBox('red')}
                {checkBox('white')}
            </Fragment>
        )
        function checkBox(id: 'red' | 'white') {
            return (
                <Fragment>
                    {' '}
                    <input
                        type="checkbox"
                        id={`cpu_${id}`}
                        value={id}
                        checked={state.autoOp[id]}
                        onChange={() =>
                            setState({
                                ...state,
                                autoOp: {
                                    ...state.autoOp,
                                    [id]: !state.autoOp[id],
                                },
                            })
                        }
                    />
                    <label htmlFor={`cpu_${id}`}>{labels[id]}</label>
                </Fragment>
            )
        }
    }
    function onEndOfMatch(state: BGMainState) {
        setState({ ...state, tag: 'PLAY', isTerminating: true })
    }
    function returnToConf(state: BGMainState) {
        setMatchKey((prev) => prev + 1)
        setState({ ...state, tag: 'CONF', selected: state.selected })
    }
    function isCrawford(
        len: number,
        score: { redScore: number; whiteScore: number }
    ) {
        return len === score.redScore + 1 || len === score.whiteScore + 1
    }
    function matchScoreConf(state: BGMainConfState) {
        const isMatchPoint = !(
            state.selected === '1pt' ||
            state.selected === 'Cubeless' ||
            state.selected === 'Unlimited'
        )
        const matchLen = matchChoiceSet[state.selected].len
        const onChange =
            (s: 'redScore' | 'whiteScore') =>
            (e: ChangeEvent<HTMLInputElement>) => {
                const v: number = parseInt(e.currentTarget.value)
                if (
                    isNaN(v) ||
                    matchLen === 0 ||
                    (matchLen !== 0 && 0 <= v && v < matchLen)
                ) {
                    const newScore = { ...state.score, [s]: v }
                    setState({
                        ...state,
                        score: newScore,
                        isCrawford: isCrawford(matchLen, newScore),
                    })
                }
            }

        return (
            <Fragment>
                {' '}
                <label htmlFor="score_red">Red:</label>
                <input
                    id="score_red"
                    type="field"
                    size={3}
                    value={
                        isNaN(state.score.redScore) ? '' : state.score.redScore
                    }
                    onChange={onChange('redScore')}
                />
                <label htmlFor="score_white">White:</label>
                <input
                    id="score_white"
                    type="field"
                    size={3}
                    value={
                        isNaN(state.score.whiteScore)
                            ? ''
                            : state.score.whiteScore
                    }
                    onChange={onChange('whiteScore')}
                />
                <input
                    type="checkbox"
                    id="matchpoint_isCrawford"
                    checked={state.isCrawford}
                    disabled={
                        !isMatchPoint || !isCrawford(matchLen, state.score)
                    }
                    onChange={(e) => {
                        setState({ ...state, isCrawford: e.target.checked })
                    }}
                />
                <label htmlFor="matchpoint_isCrawford">crawford game</label>
                <Button
                    id="reset_score"
                    role="reset"
                    onClick={() => {
                        setState({
                            ...state,
                            score: { redScore: 0, whiteScore: 0 },
                        })
                    }}
                >
                    reset
                </Button>
            </Fragment>
        )
    }
    function matchPointConf(state: BGMainConfState) {
        return (
            <Fragment>
                {matchChoice.map((value: MatchChoice) =>
                    confItem(state, value)
                )}
            </Fragment>
        )
        function confItem(state: BGMainConfState, value: MatchChoice) {
            return (
                <Fragment key={value}>
                    <input
                        type="radio"
                        name="gameConf"
                        id={value}
                        value={value}
                        checked={state.selected === value}
                        disabled={
                            gameConfSet[state.rule].forceCubeless &&
                            value !== 'Cubeless'
                        }
                        onChange={() => {
                            const matchLen = matchChoiceSet[value].len
                            const nextState: BGMainConfState = {
                                ...state,
                                selected: value,
                                score:
                                    matchLen === 0
                                        ? state.score
                                        : {
                                              redScore: Math.min(
                                                  state.score.redScore,
                                                  matchLen - 1
                                              ),
                                              whiteScore: Math.min(
                                                  state.score.whiteScore,
                                                  matchLen - 1
                                              ),
                                          },
                                isCrawford: isCrawford(matchLen, state.score),
                            }
                            setState(nextState)
                        }}
                    />
                    <label htmlFor={value}>{value}</label>
                </Fragment>
            )
        }
    }

    function terminateDialog(curState: BGMainPlayState) {
        return (
            <Dialog id={'termDialog'}>
                <Fragment>
                    <div className="csscaption" />{' '}
                    <Buttons>
                        <Button
                            id="execTerm"
                            onClick={() => returnToConf(curState)}
                        >
                            Return to setup
                        </Button>
                        <Button
                            id="cancelTerm"
                            onClick={() => {
                                setState({
                                    ...curState,
                                    isTerminating: false,
                                })
                            }}
                        >
                            Keep playing
                        </Button>
                    </Buttons>
                </Fragment>
            </Dialog>
        )
    }
    function playersConf(state: BGMainState) {
        const ids: ('red' | 'white')[] = ['red', 'white']
        return ids.map((id: 'red' | 'white') => {
            return (
                <Fragment key={id}>
                    <label htmlFor={`player_${id}`}>{labels[id]}: </label>
                    <input
                        id={`player_${id}`}
                        type="field"
                        value={state.playersConf[id].name}
                        onChange={(e) => {
                            setState({
                                ...state,
                                playersConf: {
                                    ...state.playersConf,
                                    [id]: { name: e.target.value },
                                },
                            })
                        }}
                    />
                </Fragment>
            )
        })
    }
    function gameRuleConf(state: BGMainConfState) {
        const rules: RuleLabel[] = Object.getOwnPropertyNames(
            gameConfSet
        ) as RuleLabel[]
        return (
            <Fragment>
                {rules.map((s: RuleLabel) => confItem(state, s))}
            </Fragment>
        )
        function confItem(conf: BGMainConfState, value: RuleLabel) {
            const gameConf = gameConfSet[value]
            return (
                <Fragment key={value}>
                    <input
                        type="radio"
                        name="ruleConf"
                        id={value}
                        value={value}
                        checked={conf.rule === value}
                        onChange={() => {
                            const nextState: BGMainConfState = {
                                ...conf,
                                rule: value,
                                selected: gameConf.forceCubeless
                                    ? 'Cubeless'
                                    : conf.selected,
                                position: {
                                    ...conf.position,
                                    toPlay:
                                        value === 'honSugoroku'
                                            ? 'RED'
                                            : 'OPENING',
                                },
                            }
                            setState(nextState)
                        }}
                    />
                    <label htmlFor={value}>{gameConf.name}</label>
                </Fragment>
            )
        }
    }

    function positionConf(state: BGMainConfState) {
        const text = state.position.positionID
            ? formatBoard(decodePositionID(state.position.positionID), true).join('\n')
            : ''
        return (
            <Fragment>
                <div>
                    <label htmlFor="position">PositionID: </label>
                    <input
                        id="position"
                        type="field"
                        value={state.position.positionID}
                        onChange={(position) => {
                            setState({
                                ...state,
                                position: {
                                    ...state.position,
                                    positionID: position.target.value,
                                    isValid: true,
                                },
                            })
                        }}
                    />
                    <Button
                        id="reset_posID"
                        role="reset"
                        onClick={() => {
                            setState({
                                ...state,
                                position: {
                                    ...state.position,
                                    positionID: '',
                                },
                            })
                        }}
                    >
                        reset
                    </Button>
                    <div id="confPositionID">
                        {state.position.positionID && (
                            <Fragment>
                                <div id="textBoard">
                                    X to Play:
                                    <br />
                                    <br />
                                    {text}
                                </div>
                                <Button
                                    id="revertPositionID"
                                    role="reset"
                                    onClick={() => {
                                        setState({
                                            ...state,
                                            position: {
                                                ...state.position,
                                                positionID: toPositionID(
                                                    decodePositionID(
                                                        state.position
                                                            .positionID
                                                    ).revert()
                                                ),
                                            },
                                        })
                                    }}
                                >
                                    revert
                                </Button>
                            </Fragment>
                        )}
                    </div>
                </div>
                {setupConf(state)}
            </Fragment>
        )

        function setupConf(state: BGMainConfState) {
            const position = state.position
            const onChange = (s: 'RED' | 'WHITE' | 'OPENING') => () => {
                const nextState: BGMainConfState = {
                    ...state,
                    position: {
                        ...position,
                        toPlay: s,
                    },
                }
                setState(nextState)
            }
            return (
                <Fragment>
                    <input
                        type="radio"
                        name="setupConf"
                        id="setupConf_opening"
                        value="OPENING"
                        checked={position.toPlay === 'OPENING'}
                        onChange={onChange('OPENING')}
                    />
                    <label htmlFor="setupConf_opening">Opening</label>
                    <input
                        type="radio"
                        name="setupConf"
                        id="setupConf_red"
                        value="RED"
                        checked={position.toPlay === 'RED'}
                        onChange={onChange('RED')}
                    />
                    <label htmlFor="setupConf_red">Red to Play</label>
                    <input
                        type="radio"
                        name="setupConf"
                        id="setupConf_white"
                        value="WHITE"
                        checked={position.toPlay === 'WHITE'}
                        onChange={onChange('WHITE')}
                    />
                    <label htmlFor="setupConf_white">White to Play</label>
                    <br />
                    <input
                        type="checkbox"
                        id="setupConf_presetRoll"
                        checked={position.presetRoll}
                        disabled={state.position.toPlay === 'OPENING'}
                        onChange={(e) => {
                            const nextState: BGMainConfState = {
                                ...state,
                                position: {
                                    ...state.position,
                                    presetRoll: e.target.checked,
                                },
                            }
                            setState(nextState)
                        }}
                    />
                    <label htmlFor="setupConf_presetRoll">Preset Roll</label>
                    {state.position.presetRoll && (
                        <Fragment>
                            <br />
                            {diceConf('dice1')}
                            <br />
                            {diceConf('dice2')}
                        </Fragment>
                    )}
                </Fragment>
            )
        }

        function diceConf(label: 'dice1' | 'dice2') {
            const pips: DicePip[] = [1, 2, 3, 4, 5, 6]
            return (
                <Fragment>
                    {pips.map((d: DicePip) => (
                        <Fragment key={d}>
                            {' '}
                            <input
                                type="radio"
                                name={`diceConf${label}`}
                                id={`diceConf${label}_${d}`}
                                checked={state.position[label] === d}
                                onChange={() => {
                                    const nextState: BGMainConfState = {
                                        ...state,
                                        position: {
                                            ...state.position,
                                            [label]: d,
                                        },
                                    }
                                    setState(nextState)
                                }}
                            />
                            <label htmlFor={`diceConf${label}_${d}`}>{d}</label>
                        </Fragment>
                    ))}
                </Fragment>
            )
        }
    }
}
