import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Volume2, VolumeX, RefreshCw, AlertCircle } from 'lucide-react';

const VoiceInput = ({
  onTranscript,
  isDisabled = false,
  language = 'en-US',
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState(null);
  const [transcript, setTranscript] = useState('');

  const recognitionRef = useRef(null);

  useEffect(() => {
    // Check Web Speech API support
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);

    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      const recognition = recognitionRef.current;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language;

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            setTranscript(transcript);
          }
        }
        if (finalTranscript) {
          setTranscript(finalTranscript);
          onTranscript?.(finalTranscript);
        }
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setError('Microphone permission denied. Please type your query instead.');
        } else if (event.error === 'no-speech') {
          setError('No speech detected. Please try again.');
        } else if (event.error === 'audio-capture') {
          setError('Microphone not available. Please type your query instead.');
        } else {
          setError('Speech recognition error. Please type your query instead.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };
    }
  }, [language, onTranscript]);

  const startListening = useCallback(() => {
    if (isDisabled || !recognitionRef.current || isListening) return;
    setError(null);
    setTranscript('');
    try {
      recognitionRef.current.lang = language;
      recognitionRef.current.start();
    } catch (err) {
      console.error('Failed to start recognition:', err);
      setError('Unable to start voice input. Please type your query instead.');
    }
  }, [isDisabled, language, isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  }, [isListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  if (!isSupported) {
    return (
      <button
        type="button"
        disabled
        className="w-9 h-9 rounded-full bg-border text-card flex items-center justify-center cursor-not-allowed shrink-0"
        title="Voice input not supported in this browser"
      >
        <Mic className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="relative flex items-center gap-1 shrink-0">
      {isListening ? (
        <>
          <button
            type="button"
            onClick={stopListening}
            className="w-9 h-9 rounded-full bg-gold-gradient text-white flex items-center justify-center hover:bg-gold-gradient-hover transition-colors shrink-0"
            aria-label="Stop voice recording"
            title="Stop recording"
          >
            <MicOff className="w-5 h-5" />
          </button>
          <div className="absolute -top-2 -right-2 flex items-center gap-1 px-2 py-1 rounded-full bg-white/90 backdrop-blur border border-border shadow-sm z-10">
            <div className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-[10px] font-bold text-gold">Listening…</span>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={startListening}
          disabled={isDisabled}
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
            isDisabled
              ? 'bg-border text-card cursor-not-allowed'
              : 'bg-card text-heading hover:bg-border hover:text-gold'
          }`}
          aria-label={isDisabled ? 'Voice input disabled' : 'Start voice recording'}
          title={isDisabled ? 'Voice input disabled' : 'Start voice recording'}
        >
          <Mic className="w-5 h-5" />
        </button>
      )}

      {error && (
        <div className="absolute bottom-[-28px] left-0 right-0 px-2 py-1.5 rounded-xl shadow-sm z-20 flex items-center gap-2 text-xs leading-relaxed" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444' }}>
          <AlertCircle className="w-3 h-3 shrink-0" style={{ color: '#ef4444' }} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="ml-auto text-gold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};

export default VoiceInput;