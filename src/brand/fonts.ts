import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

// Mona Sans variable font (weight 200–900, width 75–125%), SIL Open Font License.
// Loaded from public/ so renders need no network.
const handle = delayRender("Loading Mona Sans");
const face = new FontFace(
  "Mona Sans",
  `url('${staticFile("fonts/MonaSans-latin-var.woff2")}') format('woff2')`,
  { weight: "200 900", stretch: "75% 125%" },
);
face
  .load()
  .then(() => {
    document.fonts.add(face);
    continueRender(handle);
  })
  .catch((err) => cancelRender(err));
