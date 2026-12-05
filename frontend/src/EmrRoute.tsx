import { useState } from 'react';
// emr.css is imported here (not in main.tsx) so it lands in the EMR route
// chunk instead of the landing-page bundle — the landing page must load
// only style.css, exactly like the original site.
import './styles/emr.css';
import { Schedule } from './components/Schedule';
import { PatientChart } from './components/PatientChart';

export function EmrRoute() {
  const [mr, setMr] = useState<string | null>(null);
  if (mr) return <PatientChart mr={mr} onBack={() => setMr(null)} />;
  return <Schedule onSelect={setMr} />;
}