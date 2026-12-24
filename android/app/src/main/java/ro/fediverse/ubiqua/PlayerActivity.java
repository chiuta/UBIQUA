package ro.fediverse.ubiqua;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.util.ArrayList;
import org.videolan.libvlc.LibVLC;
import org.videolan.libvlc.Media;
import org.videolan.libvlc.MediaPlayer;
import org.videolan.libvlc.util.VLCVideoLayout;

/** Redare cu libVLC (VideoLAN, LGPL-2.1): protocoale și formate pe care browserul nu le are. */
public class PlayerActivity extends Activity {
  private LibVLC vlc;
  private MediaPlayer player;
  private VLCVideoLayout video;
  private TextView status;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    FrameLayout root = new FrameLayout(this);
    root.setBackgroundColor(0xff000000);
    video = new VLCVideoLayout(this);
    root.addView(video);
    status = new TextView(this);
    status.setTextColor(0xffffffff);
    status.setPadding(32, 64, 32, 32);
    String title = getIntent().getStringExtra("title");
    status.setText((title == null ? "" : title + "\n") + "Se încarcă…");
    root.addView(status, new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START));
    setContentView(root);
    ArrayList<String> options = new ArrayList<>();
    options.add("--network-caching=1500");
    options.add("--rtsp-tcp");
    vlc = new LibVLC(this, options);
    player = new MediaPlayer(vlc);
    player.setEventListener(e -> {
      if (e.type == MediaPlayer.Event.Playing) status.setText("");
      else if (e.type == MediaPlayer.Event.EncounteredError) status.setText("⚠ Nu poate fi redat (oprit, protejat sau indisponibil în țara ta).");
      else if (e.type == MediaPlayer.Event.EndReached) status.setText("Fluxul s-a încheiat.");
    });
    video.setOnClickListener(v -> { if (player.isPlaying()) player.pause(); else player.play(); });
  }

  @Override protected void onStart() {
    super.onStart();
    player.attachViews(video, null, false, false);
    Media media = new Media(vlc, Uri.parse(getIntent().getStringExtra("url")));
    media.setHWDecoderEnabled(true, false);
    player.setMedia(media);
    media.release();
    player.play();
  }

  @Override protected void onStop() {
    super.onStop();
    player.stop();
    player.detachViews();
  }

  @Override protected void onDestroy() {
    super.onDestroy();
    player.release();
    vlc.release();
  }
}
