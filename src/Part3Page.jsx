import { useRef, useState } from 'react';
import PageShell from './components/PageShell';

export default function Part3Page() {
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [transcript, setTranscript] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [checkingApi, setCheckingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState(null);

  const recorder = useRef(null);
  const audioStream = useRef(null);
  const audioChunks = useRef([]);

  function clearMessages() {
    setMessage('');
    setError('');
  }

  async function readAloud(event) {
    event.preventDefault();
    clearMessages();
    setAudioUrl('');

    if (!text.trim() && !image) {
      setError('Enter text or choose an image first.');
      return;
    }

    setLoading(true);

    try {
      let imageData = null;

      if (image) {
        imageData = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Could not read this image.'));
          reader.readAsDataURL(image);
        });
      }

      const response = await fetch('/api/ai/read-aloud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, image: imageData }),
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Audio generation failed.');
      }

      const audio = await response.blob();
      setAudioUrl(URL.createObjectURL(audio));
      setMessage('Audio is ready. Press Play to listen.');
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  async function checkElevenLabs() {
    clearMessages();
    setCheckingApi(true);
    setApiStatus(null);

    try {
      const response = await fetch('/api/ai/elevenlabs-status');
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not check ElevenLabs.');
      setApiStatus(data);
      setMessage('ElevenLabs API connection is working.');
    } catch (err) {
      setError(err.message || 'Could not connect to ElevenLabs.');
    } finally {
      setCheckingApi(false);
    }
  }

  async function transcribeAudio(audioBlob) {
    setLoading(true);
    clearMessages();

    try {
      const response = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': audioBlob.type || 'audio/webm' },
        body: audioBlob,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Transcription failed.');

      setTranscript(data.text || 'No speech was detected.');
      setMessage('Transcription completed.');
    } catch (err) {
      setError(err.message || 'Could not transcribe this recording.');
    } finally {
      setLoading(false);
    }
  }

  async function startRecording() {
    clearMessages();
    setTranscript('');

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Your browser does not support microphone recording. Try a recent Chrome or Edge.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStream.current = stream;

      const newRecorder = new MediaRecorder(stream);
      recorder.current = newRecorder;
      audioChunks.current = [];

      newRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunks.current.push(event.data);
      };

      newRecorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        audioStream.current = null;

        const audio = new Blob(audioChunks.current, {
          type: newRecorder.mimeType || 'audio/webm',
        });
        transcribeAudio(audio);
      };

      newRecorder.start();
      setRecording(true);
    } catch {
      setError('Microphone access was blocked. Allow microphone permission in your browser.');
    }
  }

  function stopRecording() {
    if (recorder.current?.state === 'recording') {
      recorder.current.stop();
      setRecording(false);
    }
  }

  return (
    <PageShell
      eyebrow="AI INTEGRATION"
      title="Accessible reading and speech tools"
      description="Listen to text or image content, or convert speech into editable text."
    >
      <div className="page-panel api-check-panel">
        <h2 className="section-title">ElevenLabs connection</h2>
        <p className="section-description">
          Check whether your API key works and see your current API character limit.
        </p>
        <button
          className="btn btn-outline"
          type="button"
          onClick={checkElevenLabs}
          disabled={checkingApi}
        >
          {checkingApi ? 'Checking…' : 'Check ElevenLabs connection'}
        </button>

        {apiStatus && (
          <p className="api-message success" role="status">
            Plan: {apiStatus.tier} · Status: {apiStatus.status} · Used: {apiStatus.used} / {apiStatus.limit} characters · Remaining: {apiStatus.remaining}
          </p>
        )}
      </div>

      <div className="ai-grid">
        <section className="page-panel">
          <p className="eyebrow">TOOL 1</p>
          <h2 className="section-title">Read text or image aloud</h2>
          <p className="section-description">
            Enter text or upload an image. The image will be described before it is read aloud.
          </p>

          <form onSubmit={readAloud}>
            <label className="field-label" htmlFor="read-text">Text to read</label>
            <textarea
              id="read-text"
              rows="6"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Paste text here…"
            />

            <label className="field-label" htmlFor="read-image">Or choose an image</label>
            <input
              id="read-image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => setImage(event.target.files?.[0] || null)}
            />
            {image && <p className="file-note">Selected: {image.name}</p>}

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Preparing audio…' : 'Convert to speech'}
            </button>
          </form>

          {audioUrl && (
            <div className="audio-result">
              <audio controls src={audioUrl}>Audio playback is not supported.</audio>
              <a className="btn btn-outline" href={audioUrl} download="beyond-sight-reading.mp3">
                Download audio
              </a>
            </div>
          )}
        </section>

        <section className="page-panel">
          <p className="eyebrow">TOOL 2</p>
          <h2 className="section-title">Speech to text</h2>
          <p className="section-description">
            Record a short message and convert your speech into editable text.
          </p>

          <div className="record-controls">
            {!recording ? (
              <button className="btn btn-primary" type="button" onClick={startRecording} disabled={loading}>
                Start microphone
              </button>
            ) : (
              <button className="btn btn-delete" type="button" onClick={stopRecording}>
                Stop and transcribe
              </button>
            )}
            {recording && <span className="recording-indicator">Recording…</span>}
            {loading && <span className="loading-message">Processing…</span>}
          </div>

          <label className="field-label" htmlFor="transcript">Recognized text</label>
          <textarea
            id="transcript"
            rows="8"
            value={transcript}
            onChange={(event) => setTranscript(event.target.value)}
            placeholder="Your transcription will appear here…"
          />
          <button
            className="btn btn-outline"
            type="button"
            disabled={!transcript}
            onClick={() => navigator.clipboard?.writeText(transcript)}
          >
            Copy text
          </button>
        </section>
      </div>

      {message && <p className="api-message success" role="status">{message}</p>}
      {error && <p className="api-message error" role="alert">{error}</p>}

      <p className="api-note">
        AI services need valid API keys in server/.env. Microphone access works on localhost or a secure HTTPS connection.
      </p>
    </PageShell>
  );
}
