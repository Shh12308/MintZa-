import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  Shirt,
  Palette,
  Sparkles,
  Home,
  Smile,
  Save,
  Crown,
  Glasses,
  Headphones,
} from "lucide-react";

const DEFAULT_PET = {
  type: "bunny",
  body: "cream",
  eyes: "happy",
  outfit: "hoodie",
  accessory: "none",
  room: "cozy",
  roomColour: "blue",
};

const PETS = [
  { id: "bunny", emoji: "🐰", name: "Bunny", ears: "long" },
  { id: "cat", emoji: "🐱", name: "Cat", ears: "cat" },
  { id: "dog", emoji: "🐶", name: "Dog", ears: "floppy" },
  { id: "fox", emoji: "🦊", name: "Fox", ears: "fox" },
  { id: "bear", emoji: "🐻", name: "Bear", ears: "round" },
  { id: "panda", emoji: "🐼", name: "Panda", ears: "round" },
];

const BODIES = [
  { id: "cream", colour: "#F7DDBE", name: "Cream" },
  { id: "pink", colour: "#F3B6C8", name: "Pink" },
  { id: "blue", colour: "#A9DDF4", name: "Blue" },
  { id: "purple", colour: "#C7B3F2", name: "Purple" },
  { id: "brown", colour: "#B87B55", name: "Brown" },
  { id: "dark", colour: "#756B78", name: "Dark" },
];

const EYES = [
  { id: "happy", label: "Happy" },
  { id: "cute", label: "Cute" },
  { id: "sleepy", label: "Sleepy" },
  { id: "excited", label: "Excited" },
];

const OUTFITS = [
  { id: "none", name: "None" },
  { id: "hoodie", name: "Hoodie" },
  { id: "jumper", name: "Jumper" },
  { id: "tshirt", name: "T-Shirt" },
  { id: "suit", name: "Smart" },
];

const ACCESSORIES = [
  { id: "none", name: "None" },
  { id: "glasses", name: "Glasses" },
  { id: "sunglasses", name: "Sunglasses" },
  { id: "headphones", name: "Headphones" },
  { id: "crown", name: "Crown" },
  { id: "bow", name: "Bow" },
];

const ROOMS = [
  {
    id: "cozy",
    name: "Cozy",
    emoji: "🛋️",
    background:
      "linear-gradient(180deg, #25203d 0%, #17152b 55%, #0b0a13 100%)",
  },
  {
    id: "garden",
    name: "Garden",
    emoji: "🌿",
    background:
      "linear-gradient(180deg, #19372d 0%, #11261f 55%, #09110e 100%)",
  },
  {
    id: "space",
    name: "Space",
    emoji: "🌙",
    background:
      "linear-gradient(180deg, #21194a 0%, #100d29 55%, #070611 100%)",
  },
  {
    id: "beach",
    name: "Beach",
    emoji: "🌴",
    background:
      "linear-gradient(180deg, #20536a 0%, #153847 55%, #08141a 100%)",
  },
];

const ROOM_COLOURS = [
  { id: "blue", colour: "#4F8CFF" },
  { id: "pink", colour: "#F472B6" },
  { id: "purple", colour: "#A78BFA" },
  { id: "green", colour: "#4ADE80" },
  { id: "yellow", colour: "#FACC15" },
];

export default function PetSittingArea({ onBack }) {
  const [pet, setPet] = useState(DEFAULT_PET);
  const [tab, setTab] = useState("pet");
  const [saved, setSaved] = useState(false);
  const [blink, setBlink] = useState(false);
  const [wave, setWave] = useState(false);
  const [happy, setHappy] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("mintza_pet");

      if (stored) {
        setPet({
          ...DEFAULT_PET,
          ...JSON.parse(stored),
        });
      }
    } catch (error) {
      console.warn("Could not load MintZa pet:", error);
    }
  }, []);

  /*
   * RANDOM BLINKING
   */
  useEffect(() => {
    let timeout;

    const blinkLoop = () => {
      const delay = 2500 + Math.random() * 3500;

      timeout = setTimeout(() => {
        setBlink(true);

        setTimeout(() => {
          setBlink(false);
          blinkLoop();
        }, 150);
      }, delay);
    };

    blinkLoop();

    return () => clearTimeout(timeout);
  }, []);

  /*
   * OCCASIONAL WAVE
   */
  useEffect(() => {
    const interval = setInterval(() => {
      setWave(true);

      setTimeout(() => {
        setWave(false);
      }, 1200);
    }, 12000);

    return () => clearInterval(interval);
  }, []);

  const updatePet = (key, value) => {
    setSaved(false);

    setPet((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const savePet = () => {
    try {
      localStorage.setItem("mintza_pet", JSON.stringify(pet));

      setSaved(true);

      setHappy(true);

      setTimeout(() => {
        setHappy(false);
      }, 1200);

      setTimeout(() => {
        setSaved(false);
      }, 2000);
    } catch (error) {
      console.error("Could not save pet:", error);
    }
  };

  const selectedRoom =
    ROOMS.find((room) => room.id === pet.room) || ROOMS[0];

  const selectedBody =
    BODIES.find((body) => body.id === pet.body) || BODIES[0];

  const selectedPet =
    PETS.find((item) => item.id === pet.type) || PETS[0];

  return (
    <div className="fixed inset-0 z-[9990] flex flex-col overflow-hidden bg-[#08080b] text-white">
      {/* ======================================================
          ROOM
      ====================================================== */}

      <div
        className="relative flex-1 min-h-0 overflow-hidden"
        style={{
          background: selectedRoom.background,
        }}
      >
        {/* Ambient glow */}
        <div
          className="absolute left-1/2 top-[18%] h-80 w-80 -translate-x-1/2 rounded-full blur-[110px] opacity-25"
          style={{
            background:
              ROOM_COLOURS.find(
                (colour) => colour.id === pet.roomColour
              )?.colour || "#4F8CFF",
          }}
        />

        {/* Floating room particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <span className="particle particle1">✦</span>
          <span className="particle particle2">·</span>
          <span className="particle particle3">✧</span>
          <span className="particle particle4">·</span>
          <span className="particle particle5">✦</span>
        </div>

        {/* Space stars */}
        {pet.room === "space" && (
          <div className="absolute inset-0 pointer-events-none">
            <span className="star star1">✦</span>
            <span className="star star2">✧</span>
            <span className="star star3">·</span>
            <span className="star star4">✦</span>
            <span className="star star5">✧</span>
            <span className="star star6">·</span>
          </div>
        )}

        {/* Room furniture */}
        <div className="absolute bottom-[27%] left-5 text-6xl opacity-90">
          {pet.room === "cozy" && "🪴"}
          {pet.room === "garden" && "🌳"}
          {pet.room === "space" && "🪐"}
          {pet.room === "beach" && "🌴"}
        </div>

        <div className="absolute bottom-[26%] right-5 text-5xl opacity-90">
          {pet.room === "cozy" && "🛋️"}
          {pet.room === "garden" && "🌻"}
          {pet.room === "space" && "🛸"}
          {pet.room === "beach" && "🏖️"}
        </div>

        {/* ======================================================
            TOP BAR
        ====================================================== */}

        <div className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between px-4 pt-5">
          <button
            type="button"
            onClick={onBack}
            className="glassButton"
            aria-label="Go back"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="text-center">
            <p className="text-lg font-black tracking-tight">
              My Pet
            </p>

            <p className="text-xs text-white/45">
              {selectedPet.name}'s little world
            </p>
          </div>

          <button
            type="button"
            onClick={savePet}
            className={`glassButton ${
              saved ? "savedButton" : ""
            }`}
            aria-label="Save pet"
          >
            {saved ? (
              <Sparkles size={20} />
            ) : (
              <Save size={19} />
            )}
          </button>
        </div>

        {/* ======================================================
            PET STAGE
        ====================================================== */}

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className={`petStage ${
              happy ? "petHappy" : ""
            }`}
          >
            {/* Shadow */}
            <div className="petShadow" />

            {/* Speech bubble */}
            {wave && (
              <div className="petBubble">
                <span>Hi! 👋</span>
              </div>
            )}

            {/* Tail */}
            <PetTail
              type={selectedPet.id}
              colour={selectedBody.colour}
            />

            {/* Character */}
            <div className="character">
              {/* Ears */}
              <PetEars
                type={selectedPet.ears}
                colour={selectedBody.colour}
              />

              {/* Head */}
              <div
                className="characterHead"
                style={{
                  background: selectedBody.colour,
                }}
              >
                {/* Ear inner */}
                <PetEarInner
                  type={selectedPet.ears}
                />

                {/* Hair */}
                <div className="cartoonHair">
                  <span />
                  <span />
                  <span />
                </div>

                {/* Eyes */}
                <div
                  className={`cartoonEyes ${
                    blink ? "blink" : ""
                  }`}
                >
                  <Eye type={pet.eyes} />
                  <Eye type={pet.eyes} />
                </div>

                {/* Nose */}
                <div className="cartoonNose" />

                {/* Mouth */}
                <div className="cartoonMouth">
                  {happy ? "◡" : "ᴗ"}
                </div>

                {/* Blush */}
                <div className="blush blushLeft" />
                <div className="blush blushRight" />

                {/* Accessories */}
                <Accessory
                  type={pet.accessory}
                />
              </div>

              {/* Neck */}
              <div
                className="characterNeck"
                style={{
                  background: selectedBody.colour,
                }}
              />

              {/* Body */}
              <PetBody
                outfit={pet.outfit}
              />

              {/* Left arm */}
              <div
                className={`characterArm armLeft ${
                  wave ? "waving" : ""
                }`}
                style={{
                  background: selectedBody.colour,
                }}
              />

              {/* Right arm */}
              <div
                className="characterArm armRight"
                style={{
                  background: selectedBody.colour,
                }}
              />

              {/* Legs */}
              <div className="characterLegs">
                <div
                  className="characterLeg"
                  style={{
                    background: selectedBody.colour,
                  }}
                />

                <div
                  className="characterLeg"
                  style={{
                    background: selectedBody.colour,
                  }}
                />
              </div>

              {/* Shoes */}
              <div className="shoes">
                <div className="shoe" />
                <div className="shoe" />
              </div>
            </div>

            {/* Name */}
            <div className="petName">
              <span>Your MintZa Pet</span>
              <span>💙</span>
            </div>
          </div>
        </div>

        {/* Floor */}
        <div className="absolute bottom-0 left-0 right-0 h-[24%] border-t border-white/5 bg-black/20">
          <div className="floorGlow" />
        </div>
      </div>

      {/* ======================================================
          CUSTOMISER
      ====================================================== */}

      <div className="flex-shrink-0 border-t border-white/10 bg-[#111114]">
        {/* Tabs */}
        <div className="flex items-center justify-around border-b border-white/5">
          <Tab
            icon={Smile}
            label="Pet"
            active={tab === "pet"}
            onClick={() => setTab("pet")}
          />

          <Tab
            icon={Shirt}
            label="Style"
            active={tab === "style"}
            onClick={() => setTab("style")}
          />

          <Tab
            icon={Home}
            label="Room"
            active={tab === "room"}
            onClick={() => setTab("room")}
          />

          <Tab
            icon={Palette}
            label="Colours"
            active={tab === "colours"}
            onClick={() => setTab("colours")}
          />
        </div>

        {/* Options */}
        <div className="customiserArea">
          {tab === "pet" && (
            <OptionRow
              items={PETS}
              selected={pet.type}
              onSelect={(id) =>
                updatePet("type", id)
              }
              renderItem={(item) => (
                <>
                  <span className="text-4xl">
                    {item.emoji}
                  </span>

                  <span>{item.name}</span>
                </>
              )}
            />
          )}

          {tab === "style" && (
            <div className="space-y-5">
              <OptionSection title="Body">
                <OptionRow
                  items={BODIES}
                  selected={pet.body}
                  onSelect={(id) =>
                    updatePet("body", id)
                  }
                  renderItem={(item) => (
                    <>
                      <span
                        className="h-10 w-10 rounded-full border-2 border-white/20"
                        style={{
                          background: item.colour,
                        }}
                      />

                      <span>{item.name}</span>
                    </>
                  )}
                />
              </OptionSection>

              <OptionSection title="Outfit">
                <OptionRow
                  items={OUTFITS}
                  selected={pet.outfit}
                  onSelect={(id) =>
                    updatePet("outfit", id)
                  }
                  renderItem={(item) => (
                    <>
                      <OutfitIcon id={item.id} />
                      <span>{item.name}</span>
                    </>
                  )}
                />
              </OptionSection>

              <OptionSection title="Accessories">
                <OptionRow
                  items={ACCESSORIES}
                  selected={pet.accessory}
                  onSelect={(id) =>
                    updatePet("accessory", id)
                  }
                  renderItem={(item) => (
                    <>
                      <AccessoryIcon id={item.id} />
                      <span>{item.name}</span>
                    </>
                  )}
                />
              </OptionSection>

              <OptionSection title="Eyes">
                <OptionRow
                  items={EYES}
                  selected={pet.eyes}
                  onSelect={(id) =>
                    updatePet("eyes", id)
                  }
                  renderItem={(item) => (
                    <EyePreview
                      type={item.id}
                    />
                  )}
                />
              </OptionSection>
            </div>
          )}

          {tab === "room" && (
            <OptionRow
              items={ROOMS}
              selected={pet.room}
              onSelect={(id) =>
                updatePet("room", id)
              }
              renderItem={(item) => (
                <>
                  <span className="text-3xl">
                    {item.emoji}
                  </span>

                  <span>{item.name}</span>
                </>
              )}
            />
          )}

          {tab === "colours" && (
            <OptionRow
              items={ROOM_COLOURS}
              selected={pet.roomColour}
              onSelect={(id) =>
                updatePet("roomColour", id)
              }
              renderItem={(item) => (
                <span
                  className="h-10 w-10 rounded-full border-2 border-white/20"
                  style={{
                    background: item.colour,
                  }}
                />
              )}
            />
          )}
        </div>
      </div>

      {/* ======================================================
          ANIMATION CSS
      ====================================================== */}

      <style>{`
        .glassButton {
          width: 44px;
          height: 44px;
          border-radius: 999px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0,0,0,.28);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255,255,255,.10);
          transition: transform .2s ease, background .2s ease;
        }

        .glassButton:active {
          transform: scale(.88);
        }

        .savedButton {
          background: rgba(74,222,128,.18);
          color: #86efac;
        }

        .petStage {
          position: relative;
          width: 250px;
          height: 430px;
          margin-top: 60px;
          animation: petIdle 3.4s ease-in-out infinite;
        }

        .petHappy {
          animation: petHappy .7s ease-in-out;
        }

        .petShadow {
          position: absolute;
          bottom: 25px;
          left: 50%;
          transform: translateX(-50%);
          width: 145px;
          height: 28px;
          border-radius: 50%;
          background: rgba(0,0,0,.42);
          filter: blur(9px);
          animation: shadowPulse 3.4s ease-in-out infinite;
        }

        .character {
          position: absolute;
          left: 50%;
          bottom: 42px;
          width: 160px;
          height: 350px;
          transform: translateX(-50%);
        }

        /* HEAD */

        .characterHead {
          position: absolute;
          z-index: 8;
          left: 50%;
          top: 5px;
          width: 142px;
          height: 132px;
          transform: translateX(-50%);
          border-radius: 48% 48% 45% 45%;
          box-shadow:
            inset -8px -10px 0 rgba(0,0,0,.05),
            0 12px 25px rgba(0,0,0,.18);
        }

        /* EARS */

        .petEar {
          position: absolute;
          z-index: 2;
          top: -54px;
          width: 54px;
          height: 76px;
          border-radius: 55% 55% 45% 45%;
          box-shadow: inset -5px -6px rgba(0,0,0,.05);
        }

        .earLeft {
          left: 13px;
          transform: rotate(-22deg);
        }

        .earRight {
          right: 13px;
          transform: rotate(22deg);
        }

        .earLong {
          height: 92px;
          width: 42px;
        }

        .earFloppy {
          transform: rotate(-35deg);
          border-radius: 60% 40% 60% 40%;
        }

        .earFloppy.earRight {
          transform: rotate(35deg);
        }

        .earRound {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          top: -32px;
        }

        .earFox {
          clip-path: polygon(50% 0%, 100% 100%, 50% 78%, 0% 100%);
          border-radius: 15px;
        }

        .earInner {
          position: absolute;
          top: -35px;
          left: 24px;
          z-index: 4;
          width: 28px;
          height: 45px;
          border-radius: 50%;
          background: rgba(244,114,182,.45);
          transform: rotate(-22deg);
        }

        .earInnerRight {
          left: auto;
          right: 24px;
          transform: rotate(22deg);
        }

        /* HAIR */

        .cartoonHair {
          position: absolute;
          top: -4px;
          left: 40px;
          z-index: 12;
          display: flex;
          gap: -4px;
        }

        .cartoonHair span {
          width: 30px;
          height: 30px;
          margin-left: -7px;
          background: #46384e;
          border-radius: 50%;
        }

        /* EYES */

        .cartoonEyes {
          position: absolute;
          left: 0;
          right: 0;
          top: 54px;
          display: flex;
          justify-content: center;
          gap: 32px;
          z-index: 10;
          transition: transform .08s ease;
        }

        .cartoonEyes.blink {
          transform: scaleY(.08);
          transform-origin: center;
        }

        .eye {
          position: relative;
          width: 18px;
          height: 24px;
          border-radius: 50%;
          background: #292333;
          box-shadow: inset 3px 3px 0 rgba(255,255,255,.35);
        }

        .eye.cute {
          height: 27px;
          width: 20px;
        }

        .eye.sleepy {
          height: 7px;
          margin-top: 8px;
          border-radius: 999px;
        }

        .eye.excited {
          background: #292333;
          box-shadow:
            inset 3px 3px 0 rgba(255,255,255,.5),
            0 0 8px rgba(255,255,255,.15);
        }

        /* FACE */

        .cartoonNose {
          position: absolute;
          z-index: 10;
          top: 82px;
          left: 50%;
          transform: translateX(-50%);
          width: 11px;
          height: 8px;
          border-radius: 50% 50% 60% 60%;
          background: #8f5e6c;
        }

        .cartoonMouth {
          position: absolute;
          z-index: 10;
          top: 89px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 17px;
          font-weight: 900;
          color: #673f4e;
        }

        .blush {
          position: absolute;
          z-index: 9;
          top: 84px;
          width: 25px;
          height: 11px;
          border-radius: 50%;
          background: rgba(244,114,182,.25);
        }

        .blushLeft {
          left: 18px;
        }

        .blushRight {
          right: 18px;
        }

        /* NECK */

        .characterNeck {
          position: absolute;
          z-index: 5;
          left: 50%;
          top: 122px;
          width: 37px;
          height: 38px;
          transform: translateX(-50%);
          border-radius: 0 0 16px 16px;
        }

        /* BODY */

        .characterBody {
          position: absolute;
          z-index: 6;
          left: 50%;
          top: 145px;
          width: 112px;
          height: 125px;
          transform: translateX(-50%);
          border-radius: 42px 42px 28px 28px;
        }

        .hoodieBody {
          background: linear-gradient(
            135deg,
            #8b7cf6,
            #6355ce
          );
        }

        .jumperBody {
          background: linear-gradient(
            135deg,
            #f08db1,
            #c95785
          );
        }

        .tshirtBody {
          background: linear-gradient(
            135deg,
            #65b9ff,
            #4384db
          );
        }

        .suitBody {
          background: linear-gradient(
            135deg,
            #252536,
            #11111b
          );
        }

        .noneBody {
          background: linear-gradient(
            135deg,
            #f5c9a8,
            #d99778
          );
        }

        .hoodiePocket {
          position: absolute;
          left: 50%;
          bottom: 17px;
          transform: translateX(-50%);
          width: 58px;
          height: 27px;
          border-radius: 8px 8px 18px 18px;
          border: 2px solid rgba(255,255,255,.18);
        }

        .hoodieString {
          position: absolute;
          top: 15px;
          width: 3px;
          height: 23px;
          border-radius: 999px;
          background: rgba(255,255,255,.5);
        }

        .stringLeft {
          left: 44px;
        }

        .stringRight {
          right: 44px;
        }

        /* ARMS */

        .characterArm {
          position: absolute;
          z-index: 4;
          top: 155px;
          width: 35px;
          height: 105px;
          border-radius: 25px;
          transform-origin: top center;
        }

        .armLeft {
          left: 5px;
          transform: rotate(15deg);
        }

        .armRight {
          right: 5px;
          transform: rotate(-15deg);
        }

        .armLeft.waving {
          animation: waveArm .35s ease-in-out 3;
        }

        /* LEGS */

        .characterLegs {
          position: absolute;
          z-index: 4;
          left: 50%;
          top: 258px;
          width: 76px;
          transform: translateX(-50%);
          display: flex;
          justify-content: space-between;
        }

        .characterLeg {
          width: 34px;
          height: 72px;
          border-radius: 18px;
        }

        .shoes {
          position: absolute;
          z-index: 6;
          left: 50%;
          top: 315px;
          width: 100px;
          transform: translateX(-50%);
          display: flex;
          justify-content: space-between;
        }

        .shoe {
          width: 47px;
          height: 24px;
          border-radius: 50% 50% 45% 45%;
          background: #292333;
          box-shadow: inset 0 -5px rgba(0,0,0,.2);
        }

        /* TAIL */

        .petTail {
          position: absolute;
          z-index: 3;
          right: 14px;
          bottom: 126px;
          width: 62px;
          height: 62px;
          border-radius: 50%;
          border: 15px solid;
          border-left-color: transparent !important;
          border-bottom-color: transparent !important;
          transform: rotate(28deg);
          animation: tailWiggle 2.5s ease-in-out infinite;
        }

        /* ACCESSORY */

        .accessoryLayer {
          position: absolute;
          z-index: 20;
          inset: 0;
          pointer-events: none;
        }

        .headphones {
          position: absolute;
          inset: -10px -8px;
          border: 7px solid #302a42;
          border-bottom-color: transparent;
          border-radius: 50%;
        }

        .headphoneCup {
          position: absolute;
          width: 27px;
          height: 39px;
          top: 46px;
          border-radius: 12px;
          background: #302a42;
        }

        .cupLeft {
          left: -10px;
        }

        .cupRight {
          right: -10px;
        }

        .glasses {
          position: absolute;
          top: 50px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 5px;
        }

        .glasses span {
          width: 40px;
          height: 27px;
          border: 3px solid #2d2736;
          border-radius: 12px;
          background: rgba(255,255,255,.12);
        }

        .glassesBridge {
          width: 13px !important;
          height: 3px !important;
          margin-top: 11px;
          border: none !important;
          border-radius: 999px !important;
          background: #2d2736;
        }

        .sunglasses span {
          background: rgba(20,20,25,.82);
        }

        .crown {
          position: absolute;
          left: 50%;
          top: -35px;
          transform: translateX(-50%);
          font-size: 38px;
          filter: drop-shadow(0 5px 5px rgba(0,0,0,.2));
        }

        .bow {
          position: absolute;
          top: 6px;
          right: 4px;
          font-size: 34px;
          transform: rotate(15deg);
        }

        /* BUBBLE */

        .petBubble {
          position: absolute;
          z-index: 50;
          top: 25px;
          right: -42px;
          padding: 10px 15px;
          border-radius: 18px;
          background: rgba(255,255,255,.94);
          color: #262130;
          font-size: 13px;
          font-weight: 800;
          box-shadow: 0 10px 30px rgba(0,0,0,.18);
          animation: bubblePop .35s ease-out;
        }

        .petBubble::after {
          content: "";
          position: absolute;
          left: 18px;
          bottom: -7px;
          width: 15px;
          height: 15px;
          background: white;
          transform: rotate(45deg);
        }

        /* NAME */

        .petName {
          position: absolute;
          left: 50%;
          bottom: 0;
          transform: translateX(-50%);
          display: flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          padding: 8px 15px;
          border-radius: 999px;
          background: rgba(0,0,0,.32);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,.08);
          font-size: 11px;
          font-weight: 800;
        }

        /* FLOOR */

        .floorGlow {
          position: absolute;
          left: 50%;
          top: -20px;
          transform: translateX(-50%);
          width: 260px;
          height: 50px;
          border-radius: 50%;
          background: rgba(255,255,255,.04);
          filter: blur(15px);
        }

        /* PARTICLES */

        .particle,
        .star {
          position: absolute;
          opacity: .25;
          animation: floatParticle 6s ease-in-out infinite;
        }

        .particle1 { top: 22%; left: 18%; }
        .particle2 { top: 30%; right: 23%; animation-delay: 1s; }
        .particle3 { top: 50%; left: 12%; animation-delay: 2s; }
        .particle4 { top: 38%; right: 12%; animation-delay: 3s; }
        .particle5 { top: 16%; right: 38%; animation-delay: 1.5s; }

        .star1 { top: 15%; left: 17%; }
        .star2 { top: 25%; right: 20%; }
        .star3 { top: 42%; left: 30%; }
        .star4 { top: 20%; right: 40%; }
        .star5 { top: 50%; right: 31%; }
        .star6 { top: 35%; left: 8%; }

        /* CUSTOMISER */

        .customiserArea {
          height: 180px;
          overflow-x: auto;
          overflow-y: hidden;
          padding: 16px;
          -webkit-overflow-scrolling: touch;
        }

        .optionCard {
          position: relative;
          flex-shrink: 0;
          min-width: 82px;
          height: 92px;
          border-radius: 20px;
          border: 1px solid rgba(255,255,255,.06);
          background: rgba(255,255,255,.03);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 7px;
          transition:
            transform .18s ease,
            background .18s ease,
            border-color .18s ease;
        }

        .optionCard:active {
          transform: scale(.94);
        }

        .optionCard.active {
          background: rgba(79,140,255,.14);
          border-color: rgba(96,165,250,.5);
          transform: translateY(-2px);
        }

        @keyframes petIdle {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }

          50% {
            transform: translateY(-9px) rotate(.7deg);
          }
        }

        @keyframes shadowPulse {
          0%, 100% {
            transform: translateX(-50%) scaleX(1);
            opacity: .42;
          }

          50% {
            transform: translateX(-50%) scaleX(.84);
            opacity: .25;
          }
        }

        @keyframes waveArm {
          0%, 100% {
            transform: rotate(15deg);
          }

          50% {
            transform: rotate(-32deg);
          }
        }

        @keyframes tailWiggle {
          0%, 100% {
            transform: rotate(28deg);
          }

          50% {
            transform: rotate(42deg);
          }
        }

        @keyframes bubblePop {
          from {
            opacity: 0;
            transform: scale(.6) translateY(8px);
          }

          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes floatParticle {
          0%, 100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-18px);
          }
        }

        @keyframes petHappy {
          0%, 100% {
            transform: scale(1);
          }

          30% {
            transform: scale(1.08) rotate(-2deg);
          }

          60% {
            transform: scale(1.04) rotate(2deg);
          }
        }

        @media (max-height: 700px) {
          .petStage {
            transform: scale(.78);
            margin-top: 20px;
          }

          .customiserArea {
            height: 155px;
          }
        }
      `}</style>
    </div>
  );
}

/* ============================================================
   CHARACTER PARTS
============================================================ */

function PetEars({ type, colour }) {
  const earClass =
    type === "long"
      ? "earLong"
      : type === "floppy"
      ? "earFloppy"
      : type === "round"
      ? "earRound"
      : type === "fox"
      ? "earFox"
      : "";

  return (
    <>
      <div
        className={`petEar earLeft ${earClass}`}
        style={{ background: colour }}
      />

      <div
        className={`petEar earRight ${earClass}`}
        style={{ background: colour }}
      />
    </>
  );
}

function PetEarInner({ type }) {
  if (type === "round") return null;

  return (
    <>
      <div className="earInner" />
      <div className="earInner earInnerRight" />
    </>
  );
}

function PetTail({ type, colour }) {
  if (type === "bunny") {
    return (
      <div
        className="petTail"
        style={{
          borderColor: colour,
          background: colour,
          width: 48,
          height: 48,
          border: "none",
          borderRadius: "50%",
          right: 9,
        }}
      />
    );
  }

  return (
    <div
      className="petTail"
      style={{
        borderColor: colour,
      }}
    />
  );
}

function Eye({ type }) {
  return (
    <div className={`eye ${type}`} />
  );
}

function PetBody({ outfit }) {
  const className =
    outfit === "hoodie"
      ? "hoodieBody"
      : outfit === "jumper"
      ? "jumperBody"
      : outfit === "tshirt"
      ? "tshirtBody"
      : outfit === "suit"
      ? "suitBody"
      : "noneBody";

  return (
    <div className={`characterBody ${className}`}>
      {outfit === "hoodie" && (
        <>
          <div className="hoodieString stringLeft" />
          <div className="hoodieString stringRight" />
          <div className="hoodiePocket" />
        </>
      )}

      {outfit === "suit" && (
        <>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              width: 2,
              height: "100%",
              background: "rgba(255,255,255,.1)",
            }}
          />

          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 38,
              transform: "translateX(-50%)",
              fontSize: 20,
            }}
          >
            ✦
          </div>
        </>
      )}
    </div>
  );
}

function Accessory({ type }) {
  if (type === "glasses") {
    return (
      <div className="accessoryLayer">
        <div className="glasses">
          <span />
          <span className="glassesBridge" />
          <span />
        </div>
      </div>
    );
  }

  if (type === "sunglasses") {
    return (
      <div className="accessoryLayer">
        <div className="glasses sunglasses">
          <span />
          <span className="glassesBridge" />
          <span />
        </div>
      </div>
    );
  }

  if (type === "headphones") {
    return (
      <div className="accessoryLayer">
        <div className="headphones" />
        <div className="headphoneCup cupLeft" />
        <div className="headphoneCup cupRight" />
      </div>
    );
  }

  if (type === "crown") {
    return (
      <div className="accessoryLayer">
        <div className="crown">👑</div>
      </div>
    );
  }

  if (type === "bow") {
    return (
      <div className="accessoryLayer">
        <div className="bow">🎀</div>
      </div>
    );
  }

  return null;
}

/* ============================================================
   OPTION ICONS
============================================================ */

function OutfitIcon({ id }) {
  if (id === "hoodie") {
    return <span className="text-3xl">🧥</span>;
  }

  if (id === "jumper") {
    return <span className="text-3xl">🧶</span>;
  }

  if (id === "tshirt") {
    return <span className="text-3xl">👕</span>;
  }

  if (id === "suit") {
    return <span className="text-3xl">✨</span>;
  }

  return <span className="text-2xl opacity-40">✕</span>;
}

function AccessoryIcon({ id }) {
  if (id === "glasses") {
    return <Glasses size={28} />;
  }

  if (id === "sunglasses") {
    return <span className="text-3xl">😎</span>;
  }

  if (id === "headphones") {
    return <Headphones size={28} />;
  }

  if (id === "crown") {
    return <Crown size={28} />;
  }

  if (id === "bow") {
    return <span className="text-3xl">🎀</span>;
  }

  return <span className="text-2xl opacity-40">✕</span>;
}

function EyePreview({ type }) {
  return (
    <div className="flex items-center justify-center gap-4">
      <Eye type={type} />
      <Eye type={type} />
    </div>
  );
}

/* ============================================================
   UI
============================================================ */

function Tab({
  icon: Icon,
  label,
  active,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 flex-col items-center gap-1 py-3 transition-colors ${
        active
          ? "text-white"
          : "text-gray-600 hover:text-gray-400"
      }`}
    >
      <Icon
        size={19}
        strokeWidth={active ? 2.5 : 2}
      />

      <span className="text-[10px] font-semibold">
        {label}
      </span>

      {active && (
        <div className="h-0.5 w-5 rounded-full bg-blue-400" />
      )}
    </button>
  );
}

function OptionSection({ title, children }) {
  return (
    <div>
      <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-600">
        {title}
      </p>

      {children}
    </div>
  );
}

function OptionRow({
  items,
  selected,
  onSelect,
  renderItem,
}) {
  return (
    <div className="flex gap-3">
      {items.map((item) => {
        const active = item.id === selected;

        return (
          <button
            type="button"
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`optionCard ${
              active ? "active" : ""
            }`}
          >
            {renderItem(item)}
          </button>
        );
      })}
    </div>
  );
}
