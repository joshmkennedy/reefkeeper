import { Codex, type ModelReasoningEffort } from '@openai/codex-sdk'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { board } from './board.ts'
import { check, type Trial } from './play.ts'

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
Coordinates are [x,z]. Paths run from entrance to seed. Routes are indexed from 0, north then south on Ember.
safeBanks are optional off-path coordinates, in swim order. Place anywhere legal, >=1.35 apart. Path crossings hurt turrets.
Range is radial. Higher damage and shorter cooldown are better. Upgrade to L2 for 80% of base cost or L3 for 120%, rounded.
L2/L3 damage scales to 1.85/3.2 times base. Each upgrade adds 0.65 range. Use turret IDs from the state.
New plants receive IDs in order starting at nextId. E.g. ["plant coral X Z","upgrade ID","go"] with numbers in place of X Z ID.
Sales refund the full price during preparation. You can sell and reposition. Surviving turrets heal after a wave.
First targets the swimmer nearest the seed. The counter field gives a species with bonus damage or slow.
Choose a list of commands for this decision. In build, end with go to resolve the whole wave. A reward, shop or evolution needs a new decision.
A blessing lasts one reef or pays instantly. Pick one free evolution. Shop purchases are optional. End shopping with enter.
Replant from scratch on each reef. Pearls, health, mutations and roster carry over. Four species max including coral.
Win with as much seed health remaining as possible. Never assume future choices or a reset.`

export async function withCodex<T>(player: Player, play: (decide: Decide) => Promise<T>) {
  check(/^gpt-[a-z0-9.-]+$/.test(player.model), 'Choose an OpenAI GPT model.')
  const dir = mkdtempSync(join(tmpdir(), 'reefkeeper-agent-'))
  try {
    const instructions = join(dir, 'player.md')
    writeFileSync(instructions, 'You are a Reefkeeper player. Use only the supplied game state. Never use tools. Return only the requested game decisions.')
    const client = new Codex({
      config: {
        model_provider: 'openai', model_instructions_file: instructions, project_doc_max_bytes: 0,
        features: { shell_tool: false, multi_agent: false, apps: false, memories: false },
      },
      configOverrides: ['mcp_servers={}'],
    })
    const thread = client.startThread({
      model: player.model, modelReasoningEffort: player.effort, workingDirectory: dir,
      skipGitRepoCheck: true, sandboxMode: 'read-only', approvalPolicy: 'never',
      webSearchMode: 'disabled', networkAccessEnabled: false,
    })

    return await play(async prompt => {
      const turn = await thread.run(prompt, { outputSchema: schema, signal: AbortSignal.timeout(120_000) })
      check(!turn.items.some(i => ['command_execution', 'mcp_tool_call', 'web_search', 'file_change'].includes(i.type)),
        'A tool was used outside the game. Excluding this attempt.')
      const decision = JSON.parse(turn.finalResponse)
      return { commands: decision.commands, intent: decision.intent,
        input: turn.usage?.input_tokens, output: turn.usage?.output_tokens }
    })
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
  offers: string[]
}

export async function playModel(trial: Trial, decide: Decide, limit: number, strategy: string, turns: TurnLog[],
  onTurn?: (turn: TurnLog) => void) {
  let feedback = ''
  while (trial.phase !== 'won' && trial.phase !== 'lost') {
    check(turns.length < limit, 'Decision limit reached.')
    const { game } = trial.run
    const goal = trial.setup.reef ? 'Clear this single reef.' : 'Clear Temple, Kelp and Ember in order.'
    const intro = turns.length ? '' : rules + '\n' + goal + '\nStrategy: ' + strategy + '\n'
    const state = { ...board(trial), nextId: game.snapshot().nextId }
    const decision = await decide(intro + feedback + JSON.stringify(state))
    const { evolution, shop } = trial.run
    const offers = (evolution?.offers ?? shop?.offers ?? game.rewards)
      .filter(card => !shop?.sold.includes(card.id)).map(card => card.id)
    const log = { ...decision, phase: trial.phase, wave: game.wave, reef: game.map.id, pearls: game.pearls,
      offers, errors: [] as string[] }
    turns.push(log)
    check(Array.isArray(decision.commands) && decision.commands.length > 0 && decision.commands.length <= 32 &&
      decision.commands.every(c => typeof c === 'string' && c.length <= 128), 'Invalid command list.')
    for (const command of decision.commands) {
      try {
        trial.act(command)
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
