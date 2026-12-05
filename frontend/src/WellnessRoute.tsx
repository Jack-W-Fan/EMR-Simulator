// Route-level chunk for Wellness Grove. emr.css travels with the EMR chunk;
// Wellness Grove is styled entirely by style.css, so it does not import it.
import { WellnessGrove } from './components/WellnessGrove';

export function WellnessRoute() {
  return <WellnessGrove />;
}