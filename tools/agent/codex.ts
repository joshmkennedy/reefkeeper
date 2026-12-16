import { Codex, type ModelReasoningEffort } from '@openai/codex-sdk'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { currentCombatVersion, hasShop, preparationRefundPercent, routeFor } from '../../src/expeditionTypes.ts'
import { waveCountFor } from '../../src/encounters.ts'
import { repeatUpgradeFee } from '../../src/species.ts'
import { ratingPrompt, ratingSchema, type Rate } from './rating.ts'
import { board } from './board.ts'
import { check, type Trial, type TrialOptions } from './play.ts'

export type Player = { model: string; effort: ModelReasoningEffort }
export type Decision = { commands: string[]; intent: string; input?: number; output?: number }
export type Decide = (prompt: string) => Promise<Decision>

const schema = {
  type: 'object', additionalProperties: false, required: ['commands', 'intent'],
  properties: {
    commands: { type: 'array', items: { type: 'string' } },
    intent: { type: 'string', description: 'Brief player-facing summary of this move, one sentence.' },
  },
}

const rules = `Play Reefkeeper, an underwater tower defense game. Use ONLY the supplied game information.
No tools, files, shell, browsing, coding or delegation. Submit game commands as plain strings, one command per array item.
Protect seed health through all waves. Spend pearls on turrets and upgrades. Kills pay pearls. Leaks cost health.
Coordinates are [x,z]. Paths run from entrance to seed. Route indices start at 0 and match routeLabels, routes and paths in order.
safeBanks are optional off-path coordinates, in swim order. Place anywhere legal, >=1.35 apart. Path crossings hurt turrets.
Range is radial. Higher damage and shorter cooldown are better. Each card's upgradeCosts lists the price to L2, then to L3.
L2/L3 damage scales to 1.85/3.2 times base. Each upgrade adds 0.65 range. Use turret IDs from the state.
New plants receive IDs in order starting at nextId. E.g. ["plant KIND X Z","upgrade ID","go"] with a roster ID and numbers in place of KIND X Z ID.
Sell to reposition. Surviving turrets heal after a wave.
First targets the swimmer nearest the seed. The counter field gives a species with bonus damage or slow.
If you lack that species, rosterResponse describes an ordinary ability on your roster. It gives no extra bonus.
Choose a list of commands for this decision. In build, end with go to resolve the whole wave. A reward, shop or evolution needs a new decision.
A blessing lasts one reef or pays instantly. Pick one free evolution. Shop purchases are optional. End shopping with enter.
Pay all shop prices in shopCurrency. Planting, upgrades and restoration always cost pearls.
Unused shells carry to the next shop. Future stock is uncertain. The final shop closes when you enter the last reef.
Replant from scratch on each reef. Pearls, health, mutations and roster carry over. Four species max including your single opener.
Win with as much seed health remaining as possible. Never assume future choices or a reset.`

export async function withCodex<T>(player: Player, play: (decide: Decide, rate: Rate, id: () => string | null) => Promise<T>,
  options: { resume?: string; deadline?: number } = {}) {
  check(/^gpt-[a-z0-9.-]+$/.test(player.model), 'Choose an OpenAI GPT model.')
  const dir = mkdtempSync(join(tmpdir(), 'reefkeeper-agent-'))
  try {
    const instructions = join(dir, 'player.md')
    writeFileSync(instructions, 'You are a Reefkeeper player. Use only the supplied game state. Never use tools. Return only the requested game decisions or post-game evaluation.')
    const client = new Codex({
      config: {
        model_provider: 'openai', model_instructions_file: instructions, project_doc_max_bytes: 0,
        features: { shell_tool: false, multi_agent: false, apps: false, memories: false },
      },
      configOverrides: ['mcp_servers={}'],
    })
    const config = {
      model: player.model, modelReasoningEffort: player.effort, workingDirectory: dir,
      skipGitRepoCheck: true, sandboxMode: 'read-only', approvalPolicy: 'never',
      webSearchMode: 'disabled', networkAccessEnabled: false,
    } as const
    const thread = options.resume ? client.resumeThread(options.resume, config) : client.startThread(config)

    async function request(prompt: string, outputSchema: object) {
      const timeout = Math.min(120_000, (options.deadline ?? Infinity) - Date.now())
      check(timeout > 0, 'Playtest window ended.')
      const turn = await thread.run(prompt, { outputSchema, signal: AbortSignal.timeout(timeout) })
      check(!turn.items.some(i => ['command_execution', 'mcp_tool_call', 'web_search', 'file_change'].includes(i.type)),
        'A tool was used outside the game. Excluding this attempt.')
      return turn
    }

    return await play(async prompt => {
      const turn = await request(prompt, schema)
      const decision = JSON.parse(turn.finalResponse)
      return { commands: decision.commands, intent: decision.intent,
        input: turn.usage?.input_tokens, output: turn.usage?.output_tokens }
    }, async result => {
      const turn = await request(ratingPrompt(result), ratingSchema)
      return JSON.parse(turn.finalResponse)
    }, () => thread.id)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export type TurnLog = Decision & {
  errors: string[]
  phase: string
  wave: number
  reef: string
  pearls: number
  shells?: number
  offers: string[]
}

export function decisionLimit(setup: TrialOptions, checkpoint?: number) {
  if (setup.reef || (setup.combatVersion ?? currentCombatVersion) < 3) {
    return checkpoint ? 36 : 24
  }
  // Budget one turn each for combat, blessings, evolutions and shop stops,
  // with additional decisions for checkpoints and corrections.
  const version = setup.combatVersion ?? currentCombatVersion
  const waves = routeFor(version).reduce((sum, reef) => sum + waveCountFor(reef, version), 0)
  return waves * (checkpoint ? 3 : 2) + (checkpoint ? 21 : 14)
}

function objective(trial: Trial) {
  if (trial.setup.reef) {
    return 'Clear this single reef.'
  }
  const { route, game } = trial.run
  const version = game.combatVersion
  const reefs = route.map(id => id + ' (' + waveCountFor(id, version) + ' waves)')
  const stops = route.filter((_, i) => hasShop(i, version))
  return 'Clear ' + reefs.join(', ') + ' in order. Shops open before ' + stops.join(', ') + '.'
}

export async function playModel(trial: Trial, decide: Decide, limit: number, strategy: string, turns: TurnLog[],
  onTurn?: (turn: TurnLog) => void, checkpoint?: number) {
  check(checkpoint === undefined || (Number.isFinite(checkpoint) && checkpoint > 0 && checkpoint < 180),
    'Use a checkpoint between 0 and 180 seconds.')
  const instructions = checkpoint ? rules.replace('resolve the whole wave',
    'advance ' + checkpoint + ' seconds. If still in combat, you can spend earned pearls or adjust targets. End that decision with go to finish the wave') : rules
  const refund = preparationRefundPercent(trial.run.game.combatVersion)
  const blessingRule = trial.run.game.combatVersion >= 6
    ? 'Choose one of three random blessings after waves 1, 3, 5, 7 and 9 on each reef.\n'
    : ''
  const finalWave = trial.run.game.combatVersion >= 17 ? 'Sales close when the final wave of each reef starts. ' : ''
  const saleRule = `Sales refund ${refund}% before a wave and 70% in combat, including upgrades. ${refund < 100 ? 'Moving costs at least 1 pearl. ' : ''}${finalWave}Check sell for the exact return.\n`
  const upgradeRule = trial.run.shopCurrency === 'shells'
    ? `Once two turrets of a species reach a level, further upgrades of that species to that level cost ${repeatUpgradeFee} extra pearls. Listed prices include this. L2 and L3 count separately, including reserves.\n`
    : ''
  let feedback = ''
  while (trial.phase !== 'won' && trial.phase !== 'lost') {
    check(turns.length < limit, 'Decision limit reached.')
    const { game } = trial.run
    const intro = turns.length ? '' : instructions + '\n' + blessingRule + saleRule + upgradeRule + objective(trial) + '\nStrategy: ' + strategy + '\n'
    const state = { ...board(trial), nextId: game.snapshot().nextId }
    const decision = await decide(intro + feedback + JSON.stringify(state))
    const { evolution, shop } = trial.run
    const offers = (evolution?.offers ?? shop?.offers ?? game.rewards)
      .filter(card => !shop?.sold.includes(card.id)).map(card => card.id)
    const log = { ...decision, phase: trial.phase, wave: game.wave, reef: game.map.id, pearls: game.pearls,
      shells: trial.run.colony.shells,
      offers, errors: [] as string[] }
    turns.push(log)
    check(Array.isArray(decision.commands) && decision.commands.length > 0 && decision.commands.length <= 32 &&
      decision.commands.every(c => typeof c === 'string' && c.length <= 128), 'Invalid command list.')
    for (const command of decision.commands) {
      try {
        if (checkpoint && log.phase === 'build' && ['go', 'start'].includes(command.trim())) {
          trial.act('start')
          trial.act('wait ' + checkpoint)
        } else {
          trial.act(command)
        }
      } catch (error) {
        log.errors.push(command + ' — ' + (error as Error).message)
        break
      }
      if (trial.phase !== log.phase) {
        break
      }
    }
    feedback = log.errors.length
      ? 'Stopped at ' + log.errors[0] + '. Earlier commands stand. Correct the move using this updated state.\n'
      : ''
    onTurn?.(log)
  }
}
