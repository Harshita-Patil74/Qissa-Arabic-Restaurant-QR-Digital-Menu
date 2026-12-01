import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, Pause, Play, Square } from 'lucide-react';

const VoiceResponse = ({
  text,
  isEnabled = false,
  voiceLanguage = 'en',
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState(null);

  const utteranceRef = useRef(null);
  const synthRef = useRef(null);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      setIsSupported(true);
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  const cancelSpeech = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsSpeaking(false);
    utteranceRef.current = null;
  }, []);

  const speak = useCallback(() => {
    if (!isEnabled || !text || !isSupported || !synthRef.current || isSpeaking) return;

    cancelSpeech();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLanguage === 'ar' ? 'ar-SA' : 'en-US';
    utterance.rate = 0.95;
    utterance.pitch = 1;

    // Try to find a voice matching the language
    const voices = synthRef.current.getVoices().filter((v) => {
      if (voiceLanguage === 'ar') return v.lang.startsWith('ar');
      return v.lang.startsWith('en');
    });
    if (voices.length > 0) {
      utterance.voice = voices[0];
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      utteranceRef.current = null;
    };
    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error);
      setError('Voice response unavailable. Text response is shown above.');
      setIsSpeaking(false);
      utteranceRef.current = null;
    };

    utteranceRef.current = utterance;
    synthRef.current.speak(utterance);
  }, [text, isEnabled, isSupported, voiceLanguage, cancelSpeech]);

  // Cancel speech on unmount
  useEffect(() => {
    return () => {
      cancelSpeech();
    };
  }, [cancelSpeech]);

  // Clear error when user interacts
  const clearError = useCallback(() => setError(null), []);

  if (!isSupported || !isEnabled) return null;

  return (
    <div className="flex items-center gap-1 shrink-0">
      {error ? (
        <div className="px-2 py-1.5 rounded-xl shadow-sm flex items-center gap-2 text-xs text-error leading-relaxed" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444' }}>
          <Square className="w-3 h-3 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={clearError} className="ml-auto text-gold hover:underline">Dismiss</button>
        </div>
      ) : (
        <button
          type="button"
          onClick={speak}
          disabled={isSpeaking || !text}
          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            isSpeaking
              ? 'bg-gold-gradient text-white'
              : 'bg-card text-heading hover:bg-border hover:text-gold'
          }`}
          aria-label={isSpeaking ? 'Pause voice response' : 'Play voice response'}
          title={isSpeaking ? 'Pause voice response' : 'Play voice response'}
        >
          {isSpeaking ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>
      )}
    </div>
  );
};

export default VoiceResponse;