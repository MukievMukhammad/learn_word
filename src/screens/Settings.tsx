import { useStore } from '../store/useStore'
import { DEFAULT_SCHEDULE_MIN } from '../db/schema'
import { Icon } from '../components/Icon'

function fmtInterval(min: number): string {
  if (min < 60) return `${min} мин`
  if (min < 1440) return `${Math.round(min / 60)} ч`
  if (min < 10080) return `${Math.round(min / 1440)} дн`
  if (min < 43200) return `${Math.round(min / 10080)} нед`
  return `${Math.round(min / 43200)} мес`
}

export function Settings() {
  const settings = useStore((s) => s.settings)
  const update = useStore((s) => s.updateSettings)

  const setSchedule = (next: number[]) => update({ ebbinghausSchedule: next })

  return (
    <div className="screen">
      <div className="screen-title">Настройки</div>
      <div className="muted" style={{ fontSize: 14, marginBottom: 24 }}>
        параметры обучения и повторений
      </div>

      <Stepper
        label="Размер группы"
        hint="слов в одной группе (5–10)"
        value={settings.groupSize}
        min={3}
        max={12}
        onChange={(v) => update({ groupSize: v })}
      />
      <Stepper
        label="Множитель объединения"
        hint="сколько узлов сливать в один (2–4)"
        value={settings.mergeFactor}
        min={2}
        max={4}
        onChange={(v) => update({ mergeFactor: v })}
      />
      <Stepper
        label="Лимит скорости"
        hint="секунд на слово для «чисто»"
        value={settings.speedLimitSec}
        min={2}
        max={10}
        suffix="с"
        onChange={(v) => update({ speedLimitSec: v })}
      />

      <div className="section-label" style={{ marginTop: 24 }}>
        Сетка Эббингауза
      </div>
      <div className="card" style={{ padding: 16 }}>
        <div className="chips" style={{ marginBottom: 12 }}>
          {settings.ebbinghausSchedule.map((min, i) => (
            <span key={i} className="chip chip-active" style={{ gap: 8 }}>
              {fmtInterval(min)}
              <button
                aria-label="Удалить интервал"
                style={{ display: 'inline-flex' }}
                onClick={() =>
                  setSchedule(settings.ebbinghausSchedule.filter((_, j) => j !== i))
                }
              >
                <Icon name="x" size={12} color="var(--on-accent)" />
              </button>
            </span>
          ))}
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {[15, 60, 120, 720, 1440, 4320, 10080, 43200].map((m) => (
            <button
              key={m}
              className="chip"
              onClick={() =>
                setSchedule(
                  [...settings.ebbinghausSchedule, m].sort((a, b) => a - b),
                )
              }
            >
              + {fmtInterval(m)}
            </button>
          ))}
        </div>
        <button
          className="btn btn-ghost btn-block"
          style={{ marginTop: 14 }}
          onClick={() => setSchedule([...DEFAULT_SCHEDULE_MIN])}
        >
          Сбросить к умолчанию
        </button>
      </div>

      <p className="muted" style={{ fontSize: 12, marginTop: 24, textAlign: 'center' }}>
        Данные хранятся локально на этом устройстве.
      </p>
    </div>
  )
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string
  hint: string
  value: number
  min: number
  max: number
  suffix?: string
  onChange: (v: number) => void
}) {
  return (
    <div className="card" style={{ padding: 16, marginBottom: 12 }}>
      <div className="spread">
        <div>
          <div style={{ fontWeight: 600 }}>{label}</div>
          <div className="muted" style={{ fontSize: 13 }}>
            {hint}
          </div>
        </div>
        <div className="stepper">
          <button
            className="stepper-btn"
            disabled={value <= min}
            onClick={() => onChange(Math.max(min, value - 1))}
          >
            −
          </button>
          <span className="num stepper-val">
            {value}
            {suffix ?? ''}
          </span>
          <button
            className="stepper-btn"
            disabled={value >= max}
            onClick={() => onChange(Math.min(max, value + 1))}
          >
            +
          </button>
        </div>
      </div>
    </div>
  )
}
