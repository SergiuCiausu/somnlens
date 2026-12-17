import { Composition, registerRoot } from 'remotion';
import { Trailer, LEN } from './Trailer.jsx';
registerRoot(() => <Composition id="Trailer" component={Trailer} durationInFrames={LEN} fps={60} width={1920} height={1080} />);
