import { useLocale } from '../i18n';
import type { ProgressSummary } from '../recordProgress';
import styles from './ProgressMeter.module.css';

interface Props {
  summary: ProgressSummary;
  /** Prefix of the accessible label, e.g. "Vincent — Le Monument" */
  label: string;
}

/** Fraction and small bar; the bar has one segment per step for tiered triumphs. */
export default function ProgressMeter({ summary, label }: Props) {
  const { t } = useLocale();
  const { current, total, segments, next } = summary;
  const points = next ? `${next.current.toLocaleString()}/${next.total.toLocaleString()}` : undefined;
  const detail = points ? `${t.intervals} ${current}/${total} (${points})` : `${current}/${total}`;
  return (
    <span className={styles.progress} role="img" aria-label={`${label} : ${detail}`} title={points}>
      <span className={styles.text}>{current}/{total}</span>
      <span className={styles.bar} style={{ width: Math.max(32, segments.length * 6) }}>
        {segments.map((ratio, i) => (
          <span key={i} className={styles.segment}>
            <span className={styles.fill} style={{ width: `${Math.round(ratio * 100)}%` }} />
          </span>
        ))}
      </span>
    </span>
  );
}
