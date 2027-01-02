import { motion } from 'motion/react';
import { BlurText, page, useReady } from '../components/ui.jsx';
import { MonthlyComparison, CategoryCompare } from '../components/Compare.jsx';
import { MonthPicker } from './Home.jsx';

export default function Analytics({ tx, mk, setMk }) {
  const ready = useReady();
  return (
    <motion.div variants={page} initial="initial" animate="animate" exit="exit" className="narrow">
      <div className="pghead"><BlurText parts={[['Spending ', false], ['analytics', true]]} /><MonthPicker mk={mk} setMk={setMk} className="light" /></div>
      <div className="stackcol">
        <MonthlyComparison tx={tx} mk={mk} ready={ready} />
        <CategoryCompare tx={tx} mk={mk} ready={ready} />
      </div>
    </motion.div>
  );
}
