import { motion } from 'motion/react';
import { Download, Upload, RotateCcw, Trash2, Sun, Moon, Bot, Send } from 'lucide-react';
import { BlurText, Card, Seg, page, useReady } from '../components/ui.jsx';
import { AI_STATUS } from '../services/aiExpense.js';

function Row({ icon: Icon, title, text, children }) {
  return <div className="srow"><span className="tic"><Icon size={20} aria-hidden="true" /></span><div className="smid"><b>{title}</b><small>{text}</small></div>{children}</div>;
}

export default function Settings({ theme, setTheme, sampleCount, total, onImport, onExport, onResetSample, onClearSample, onClearAll }) {
  const ready = useReady();
  return (
    <motion.div variants={page} initial="initial" animate="animate" exit="exit" className="narrow">
      <BlurText parts={[['App ', false], ['settings', true]]} />
      <div className="stackcol" style={{ marginTop: 18 }}>
        <Card ready={ready} className="sc"><div className="ch"><h3>Appearance</h3></div>
          <Row icon={theme === 'light' ? Sun : Moon} title="Theme" text="Switch between light and dark mode."><Seg label="Theme" value={theme} onChange={setTheme} options={[['light', 'Light'], ['dark', 'Dark']]} /></Row></Card>

        <Card ready={ready} className="sc"><div className="ch"><h3>Your data</h3><span className="lbl">{total} transactions{sampleCount ? ` · ${sampleCount} sample` : ''}</span></div>
          <Row icon={Download} title="Export data" text="Download all transactions as a JSON file."><button className="btn" onClick={onExport}>Export</button></Row>
          <Row icon={Upload} title="Import JSON" text="Add entries from the audio-to-JSON pipeline."><button className="btn" onClick={onImport}>Import</button></Row>
          <Row icon={RotateCcw} title="Reset sample data" text="Regenerate 12 months of clearly marked sample expenses."><button className="btn" onClick={onResetSample}>Reset</button></Row>
          <Row icon={Trash2} title="Remove sample data" text="Delete sample entries and keep only your own."><button className="btn" onClick={onClearSample} disabled={!sampleCount}>Remove</button></Row>
          <Row icon={Trash2} title="Delete all data" text="Permanently remove every transaction from this device."><button className="btn danger" onClick={onClearAll}>Delete all</button></Row></Card>

        <Card ready={ready} className="sc"><div className="ch"><h3>Integrations</h3></div>
          <Row icon={Bot} title="Gemini AI" text="Smart expense extraction from voice and text."><span className={`status ${AI_STATUS.gemini ? 'on' : ''}`}>{AI_STATUS.gemini ? 'Connected' : 'Not connected'}</span></Row>
          <Row icon={Send} title="Telegram bot" text="Log expenses by sending a message or voice note."><span className={`status ${AI_STATUS.telegram ? 'on' : ''}`}>{AI_STATUS.telegram ? 'Connected' : 'Not connected'}</span></Row>
          <p className="sub2" style={{ marginTop: 10 }}>Until the backend is connected, the AI assistant uses a simple on-device preview parser.</p></Card>

        <p className="foot">SpendFlow · Understand where your money goes.</p>
      </div>
    </motion.div>
  );
}
