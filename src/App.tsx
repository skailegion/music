import { Sidebar } from "./components/Sidebar";
import { MainView } from "./components/MainView";
import { PlayerBar } from "./components/PlayerBar";
import { QueueDrawer } from "./components/QueueDrawer";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useGlobalShortcuts } from "./hooks/useGlobalShortcuts";
import "./App.css";

export function App() {
  const {
    currentTrack,
    currentTime,
    duration,
    seek,
    seekBy,
    handlePrev,
    nextTrack,
  } = useAudioEngine();

  useGlobalShortcuts(seekBy);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0d0d0d] text-white overflow-hidden">
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar />
        <MainView />
        <QueueDrawer />
      </div>

      <PlayerBar
        currentTrack={currentTrack}
        currentTime={currentTime}
        duration={duration}
        onSeek={seek}
        onPrev={handlePrev}
        onNext={() => nextTrack(false)}
      />
    </div>
  );
}

export default App;
