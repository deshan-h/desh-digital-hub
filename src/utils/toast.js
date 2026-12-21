import React from 'react';
import toast from 'react-hot-toast';
import RichToastCard from '../components/common/RichToastCard';

const playSound = (type) => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'error') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    }
  } catch {
    // Ignore audio context restriction errors
  }
};

const showRichToast = ({
  id,
  title,
  message = '',
  tone = 'info',
  duration = 5500,
  sound = 'success',
  actionLabel = '',
  onAction = null
}) => {
  if (sound !== 'none') {
    playSound(sound);
  }
  return toast.custom(
    (t) =>
      React.createElement(RichToastCard, {
        toastInstance: t,
        title,
        message,
        tone,
        actionLabel,
        onAction
      }),
    { id, duration }
  );
};

export const notify = {
  success: (msg, options = {}) =>
    showRichToast({
      id: options.id,
      title: options.title || 'Success',
      message: msg,
      tone: 'emerald',
      duration: options.duration ?? 3800,
      sound: 'success',
      actionLabel: options.actionLabel,
      onAction: options.onAction
    }),
  error: (msg, options = {}) =>
    showRichToast({
      id: options.id,
      title: options.title || 'Action Required',
      message: msg,
      tone: 'error',
      duration: options.duration ?? 5000,
      sound: 'error',
      actionLabel: options.actionLabel,
      onAction: options.onAction
    }),
  info: (msg, options = {}) =>
    showRichToast({
      id: options.id,
      title: options.title || 'Notice',
      message: msg,
      tone: 'info',
      duration: options.duration ?? 4500,
      sound: 'success',
      actionLabel: options.actionLabel,
      onAction: options.onAction
    }),
  warning: (msg, options = {}) =>
    showRichToast({
      id: options.id,
      title: options.title || 'Warning',
      message: msg,
      tone: 'amber',
      duration: options.duration ?? 5000,
      sound: 'success',
      actionLabel: options.actionLabel,
      onAction: options.onAction
    }),
  rich: showRichToast
};
