import { useCallback, useRef, useState } from 'react';
import Modal from './Modal';
import './RefusalBauble.css';

const spots = [
  { x: .6, y: .33 }, { x: .18, y: .81 },
  { x: .8, y: .67 }, { x: .43, y: .88 },
  { x: .47, y: .47 }, { x: .64, y: .65 },
  { x: .3, y: .76 }, { x: .65, y: .85 },
];
const message = 'úii chức năng lỗi gòi chưa fix,chọn lại quả cầu khác nhe bannn🗿🗿🗿';

export default function RefusalBauble() {
  const [position, setPosition] = useState(spots[0]);
  const [open, setOpen] = useState(false);
  const lastDodge = useRef(-Infinity);
  const close = useCallback(() => setOpen(false), []);

  function dodge(event) {
    // Touch and keyboard users can activate the bauble normally.
    if (event.pointerType !== 'mouse' || performance.now() - lastDodge.current < 150) return;
    const button = event.currentTarget;
    const stage = button.closest('.tree-stage').getBoundingClientRect();
    const own = button.getBoundingClientRect();
    const others = [...button.parentElement.querySelectorAll('.date-bauble:not(.refusal-bauble)')]
      .map(el => el.getBoundingClientRect());
    const candidates = spots.filter(spot => {
      if (spot === position) return false;
      const x = stage.left + stage.width * spot.x;
      const y = stage.top + stage.height * spot.y;
      // Keep all date buttons clear, even on the smallest mobile layout.
      return others.every(other => {
        const dx = (x - (other.left + other.width / 2)) / ((own.width + other.width) / 2 + 5);
        const dy = (y - (other.top + other.height / 2)) / ((own.height + other.height) / 2 + 5);
        return dx * dx + dy * dy > 1;
      });
    });
    candidates.sort((a, b) => {
      const distance = spot => Math.hypot(stage.left + stage.width * spot.x - event.clientX, stage.top + stage.height * spot.y - event.clientY);
      return distance(b) - distance(a);
    });
    if (candidates.length) {
      lastDodge.current = performance.now();
      setPosition(candidates[0]);
    }
  }

  return <>
    <button type="button" className="date-bauble refusal-bauble" style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
      onPointerEnter={dodge} onPointerMove={dodge} onClick={() => setOpen(true)} aria-label="Từ chối">
      <span className="bauble-cap"/><span className="refusal-label">Từ<br/>chối</span>
    </button>
    {open && <Modal title="Từ chối" onClose={close} className="refusal-modal">
      <div className="refusal-modal-icon" aria-hidden="true">🗿</div>
      <h2>{message}</h2>
      <button className="primary" onClick={close}>Chọn quả cầu khác</button>
    </Modal>}
  </>;
}
