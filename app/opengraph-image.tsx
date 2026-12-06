import { ImageResponse } from "next/og";
import { getOgFonts, satoriText } from "@/lib/og-image";

export const alt = "MenuJo - دليل منيوهات مطاعم الأردن";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const fonts = await getOgFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "58px 72px",
          color: "#f8fafc",
          background: "linear-gradient(125deg, #071a2c 0%, #102c3c 58%, #075a4b 100%)",
          fontFamily: "IBM Plex Sans Arabic",
          direction: "ltr",
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 480,
            height: 480,
            borderRadius: 240,
            top: -190,
            left: -90,
            background: "rgba(18, 185, 129, 0.15)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 330,
            height: 330,
            borderRadius: 165,
            bottom: -180,
            right: 210,
            border: "2px solid rgba(255,255,255,0.12)",
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 1 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              direction: "ltr",
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            <span style={{ width: 11, height: 11, borderRadius: 6, background: "#25d39a" }} />
            <span>MenuJo</span>
          </div>
          <div
            style={{
              display: "block",
              direction: "rtl",
              textAlign: "right",
              unicodeBidi: "plaintext",
              border: "1px solid rgba(255,255,255,0.22)",
              borderRadius: 999,
              padding: "9px 20px",
              color: "#c5f6df",
              fontSize: 20,
              fontWeight: 400,
            }}
          >
            {satoriText("اكتشف مطاعم الأردن", true)}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 18,
            maxWidth: 900,
            width: "100%",
            zIndex: 1,
          }}
        >
          <div
            style={{
              display: "block",
              width: "100%",
              direction: "rtl",
              textAlign: "right",
              unicodeBidi: "plaintext",
              color: "#5ee7b1",
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            {satoriText("منيوهات، أطباق، وتجارب محلية", true)}
          </div>
          <div
            style={{
              display: "block",
              width: "100%",
              direction: "rtl",
              textAlign: "right",
              unicodeBidi: "plaintext",
              fontSize: 64,
              lineHeight: 1.35,
              fontWeight: 700,
            }}
          >
            {satoriText("دليل منيوهات مطاعم الأردن", true)}
          </div>
          <div
            style={{
              display: "block",
              width: "100%",
              direction: "rtl",
              textAlign: "right",
              unicodeBidi: "plaintext",
              color: "#d1dce4",
              fontSize: 25,
              lineHeight: 1.5,
            }}
          >
            {satoriText("اعثر على مطعمك القادم وتصفّح المنيو بكل سهولة", true)}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 1 }}>
          <div style={{ display: "flex", color: "#a9bac6", fontSize: 19, direction: "ltr" }}>
            menu-jo.vercel.app
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              direction: "ltr",
              fontSize: 19,
              color: "#d5e5e9",
            }}
          >
            <span style={{ width: 9, height: 9, borderRadius: 5, background: "#f8c451" }} />
            <span style={{ direction: "rtl", textAlign: "right", unicodeBidi: "plaintext" }}>
              {satoriText("دليلك لاختيار ألذ وجبة", true)}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
