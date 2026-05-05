
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { decode, decodeAudioData } from '../utils/audio';

interface AudioPlayerProps {
  audioBase64: string;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioBase64 }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  
  const SAMPLE_RATE = 24000;
  const NUM_CHANNELS = 1;

  useEffect(() => {
    const setupAudio = async () => {
      try {
        if (!audioBase64) return;
        
        // Ensure AudioContext is only created once
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: SAMPLE_RATE });
        }
        
        const decodedBytes = decode(audioBase64);
        const buffer = await decodeAudioData(decodedBytes, audioContextRef.current, SAMPLE_RATE, NUM_CHANNELS);
        audioBufferRef.current = buffer;
        setDuration(buffer.duration);
        setIsReady(true);
      } catch (error) {
        console.error("Error setting up audio:", error);
      }
    };
    setupAudio();

    return () => {
        // Cleanup on component unmount
        sourceNodeRef.current?.stop();
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
        cancelAnimationFrame(animationFrameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBase64]);

  const updateProgress = useCallback(() => {
    if (isPlaying && audioContextRef.current) {
      const elapsedTime = audioContextRef.current.currentTime - startTimeRef.current;
      const newProgress = ((pausedAtRef.current + elapsedTime) / duration) * 100;
      setProgress(Math.min(newProgress, 100));
      animationFrameRef.current = requestAnimationFrame(updateProgress);
    }
  }, [isPlaying, duration]);

  const play = useCallback(() => {
    if (!audioBufferRef.current || !audioContextRef.current) return;
    if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
    }
    
    sourceNodeRef.current = audioContextRef.current.createBufferSource();
    sourceNodeRef.current.buffer = audioBufferRef.current;
    sourceNodeRef.current.connect(audioContextRef.current.destination);

    sourceNodeRef.current.onended = () => {
      setIsPlaying(false);
      pausedAtRef.current = 0;
      setProgress(0);
      cancelAnimationFrame(animationFrameRef.current);
    };

    startTimeRef.current = audioContextRef.current.currentTime;
    sourceNodeRef.current.start(0, pausedAtRef.current);
    setIsPlaying(true);
    animationFrameRef.current = requestAnimationFrame(updateProgress);
  }, [updateProgress]);

  const pause = useCallback(() => {
    if (!sourceNodeRef.current || !audioContextRef.current) return;
    
    cancelAnimationFrame(animationFrameRef.current);
    pausedAtRef.current += audioContextRef.current.currentTime - startTimeRef.current;
    sourceNodeRef.current.stop();
    setIsPlaying(false);
  }, []);

  const togglePlayPause = () => {
    if (!isReady) return;
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
  const currentTime = (progress / 100) * duration;

  return (
    <div className="w-full bg-white dark:bg-slate-800 rounded-lg shadow-lg p-4 sm:p-6 flex items-center space-x-4">
      <button
        onClick={togglePlayPause}
        disabled={!isReady}
        className="flex-shrink-0 w-14 h-14 rounded-full bg-indigo-600 text-white disabled:bg-slate-400 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? (
          <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v4a1 1 0 11-2 0V8z" clipRule="evenodd"></path></svg>
        ) : (
          <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"></path></svg>
        )}
      </button>
      <div className="w-full">
        <div className="relative h-2 bg-slate-200 dark:bg-slate-600 rounded-full">
          <div
            className="absolute top-0 left-0 h-full bg-indigo-500 rounded-full"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400 mt-2">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;
