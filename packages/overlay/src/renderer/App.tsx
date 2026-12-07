// オーバーレイ画面のルート。演出はここに重ねていく
import ScreenFlash from './effects/ScreenFlash';

function App() {
  return (
    <div className="overlay-root">
      <ScreenFlash />
    </div>
  );
}

export default App;
