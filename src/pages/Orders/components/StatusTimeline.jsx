import { CheckIcon, TruckIcon, PackageIcon } from "../../../components/icons/Icons";
import { TIMELINE_STEPS, STEP_META } from "../../../constants/orders";

/* Icon per step — defined here to keep JSX out of the constants file */
const STEP_ICONS = {
  pending:   <PackageIcon />,
  accepted:  <CheckIcon />,
  shipped:   <TruckIcon />,
  delivered: <CheckIcon />,
};

export default function StatusTimeline({ status }) {
  const currentStep = TIMELINE_STEPS.indexOf(status);

  return (
    <div className="order-timeline" aria-label="Progression de la commande">
      {TIMELINE_STEPS.map((step, i) => {
        const done   = i <= currentStep;
        const active = i === currentStep;
        return (
          <div
            key={step}
            className={`order-timeline__step ${done ? "is-done" : ""} ${active ? "is-active" : ""}`}
          >
            <div className="order-timeline__node">
              <span className="order-timeline__icon">
                {done ? <CheckIcon /> : STEP_ICONS[step]}
              </span>
            </div>
            {i < TIMELINE_STEPS.length - 1 && (
              <div className={`order-timeline__line ${i < currentStep ? "is-done" : ""}`} />
            )}
            <p className="order-timeline__label">{STEP_META[step].label}</p>
          </div>
        );
      })}
    </div>
  );
}
