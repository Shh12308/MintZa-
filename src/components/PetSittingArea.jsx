import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  Shirt,
  Palette,
  Sparkles,
  Home,
  Smile,
  Save,
} from "lucide-react";

const DEFAULT_PET = {
  type: "bunny",
  skin: "cream",
  hair: "brown",
  eyes: "happy",
  outfit: "hoodie",
  accessory: "none",
  room: "cozy",
  roomColour: "blue",
};

const PETS = [
  { id: "bunny", emoji: "🐰", name: "Bunny", ear: "bunny", tail: "round" },
  { id: "cat", emoji: "🐱", name: "Cat", ear: "cat", tail: "cat" },
  { id: "dog", emoji: "🐶", name: "Dog", ear: "dog", tail: "dog" },
  { id: "fox", emoji: "🦊", name: "Fox", ear: "fox", tail: "fox" },
  { id: "bear", emoji: "🐻", name: "Bear", ear: "bear", tail: "round" },
  { id: "panda", emoji: "🐼", name: "Panda", ear: "bear", tail: "round" },
];

const SKINS = [
  { id: "cream", colour: "#f7ead5", name: "Cream" },
  { id: "peach", colour: "#f2c3a5", name: "Peach" },
  { id: "pink", colour: "#efb7c8", name: "Pink" },
  { id: "blue", colour: "#add9eb", name: "Blue" },
  { id: "purple", colour: "#cdb9eb", name: "Lavender" },
  { id: "brown", colour: "#b9825b", name: "Brown" },
  { id: "dark", colour: "#765e58", name: "Warm Brown" },
];

const HAIR = [
  { id: "brown", colour: "#573b32", name: "Brown" },
  { id: "black", colour: "#17151a", name: "Black" },
  { id: "blonde", colour: "#e6bd70", name: "Blonde" },
  { id: "pink", colour: "#ed8fb3", name: "Pink" },
  { id: "blue", colour: "#72b9df", name: "Blue" },
  { id: "purple", colour: "#a98ad7", name: "Purple" },
];

const EYES = [
  { id: "happy", label: "Happy", eyes: "•ᴗ•" },
  { id: "cute", label: "Cute", eyes: "◕ᴗ◕" },
  { id: "sleepy", label: "Sleepy", eyes: "˘ᴗ˘" },
  { id: "excited", label: "Excited", eyes: "★ᴗ★" },
];

const OUTFITS = [
  {
    id: "none",
    emoji: "",
    name: "None",
    colour: "#555",
  },
  {
    id: "hoodie",
    emoji: "♡",
    name: "Hoodie",
    colour: "#64748b",
  },
  {
    id: "jumper",
    emoji: "✦",
    name: "Jumper",
    colour: "#9b7bd0",
  },
  {
    id: "tshirt",
    emoji: "",
    name: "T-Shirt",
    colour: "#6ea8c7",
  },
  {
    id: "suit",
    emoji: "",
    name: "Smart",
    colour: "#252938",
  },
];

const ACCESSORIES = [
  { id: "none", emoji: "✕", name: "None" },
  { id: "glasses", emoji: "👓", name: "Glasses" },
  { id: "sunglasses", emoji: "🕶️", name: "Shades" },
  { id: "headphones", emoji: "🎧", name: "Headphones" },
  { id: "crown", emoji: "👑", name: "Crown" },
  { id: "bow", emoji: "🎀", name: "Bow" },
];

const ROOMS = [
  {
    id: "cozy",
    name: "Cozy",
    emoji: "🛋️",
    background:
      "linear-gradient(180deg, #25243d 0%, #151625 55%, #09090b 100%)",
  },
  {
    id: "garden",
    name: "Garden",
    emoji: "🌿",
    background:
      "linear-gradient(180deg, #1d382c 0%, #14241d 55%, #09090b 100%)",
  },
  {
    id: "space",
    name: "Space",
    emoji: "🌙",
    background:
      "linear-gradient(180deg, #201943 0%, #0e0b20 55%, #09090b 100%)",
  },
  {
    id: "beach",
    name: "Beach",
    emoji: "🌴",
    background:
      "linear-gradient(180deg, #20475a 0%, #142c38 55%, #09090b 100%)",
  },
];

const ROOM_COLOURS = [
  { id: "blue", colour: "#4f8cff" },
  { id: "pink", colour: "#f472b6" },
  { id: "purple", colour: "#a78bfa" },
  { id: "green", colour: "#4ade80" },
  { id: "yellow", colour: "#facc15" },
];

export default function PetSittingArea({ onBack }) {
  const [pet, setPet] = useState(DEFAULT_PET);
  const [tab, setTab] = useState("pet");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const savedPet = localStorage.getItem("mintza_pet");

      if (savedPet) {
        setPet({
          ...DEFAULT_PET,
          ...JSON.parse(savedPet),
        });
      }
    } catch (error) {
      console.warn("Could not load MintZa pet:", error);
    }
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

      setTimeout(() => {
        setSaved(false);
      }, 2000);
    } catch (error) {
      console.error("Could not save pet:", error);
    }
  };

  const selectedRoom =
    ROOMS.find((room) => room.id === pet.room) || ROOMS[0];

  const selectedSkin =
    SKINS.find((skin) => skin.id === pet.skin) || SKINS[0];

  const selectedHair =
    HAIR.find((hair) => hair.id === pet.hair) || HAIR[0];

  const selectedEyes =
    EYES.find((eyes) => eyes.id === pet.eyes) || EYES[0];

  const selectedOutfit =
    OUTFITS.find((outfit) => outfit.id === pet.outfit) ||
    OUTFITS[0];

  const selectedAccessory =
    ACCESSORIES.find(
      (accessory) => accessory.id === pet.accessory
    ) || ACCESSORIES[0];

  const selectedPet =
    PETS.find((item) => item.id === pet.type) || PETS[0];

  return (
    <div className="fixed inset-0 z-[9990] bg-[#09090b] text-white flex flex-col overflow-hidden">
      {/* =====================================================
          PET ROOM
      ====================================================== */}

      <div
        className="relative flex-1 min-h-0 overflow-hidden"
        style={{
          background: selectedRoom.background,
        }}
      >
        {/* Room glow */}
        <div
          className="absolute top-16 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-[110px] opacity-20"
          style={{
            background:
              ROOM_COLOURS.find(
                (colour) => colour.id === pet.roomColour
              )?.colour || "#4f8cff",
          }}
        />

        {/* Space stars */}
        {pet.room === "space" && (
          <div className="absolute inset-0 pointer-events-none">
            <span className="absolute top-[15%] left-[15%] text-lg">
              ✦
            </span>

            <span className="absolute top-[25%] right-[18%] text-xs">
              ✦
            </span>

            <span className="absolute top-[40%] left-[30%] text-xs">
              ·
            </span>

            <span className="absolute top-[18%] right-[40%]">
              ✧
            </span>

            <span className="absolute top-[50%] right-[30%] text-xs">
              ✦
            </span>

            <span className="absolute top-[32%] left-[70%]">
              ·
            </span>
          </div>
        )}

        {/* Room decorations */}
        <div className="absolute bottom-[32%] left-6 text-5xl">
          {pet.room === "garden" && "🪴"}
          {pet.room === "cozy" && "🪴"}
          {pet.room === "space" && "🪐"}
          {pet.room === "beach" && "🌴"}
        </div>

        <div className="absolute bottom-[30%] right-6 text-4xl">
          {pet.room === "cozy" && "🛋️"}
          {pet.room === "garden" && "🌻"}
          {pet.room === "space" && "🛸"}
          {pet.room === "beach" && "🏖️"}
        </div>

        {/* =====================================================
            TOP BAR
        ====================================================== */}

        <div className="absolute top-0 left-0 right-0 z-30 px-4 pt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-md border border-white/10 flex items-center justify-center active:scale-95"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="text-center">
            <p className="font-bold text-lg">My Pet</p>

            <p className="text-xs text-white/50">
              {selectedPet.name}'s room
            </p>
          </div>

          <button
            type="button"
            onClick={savePet}
            className={`w-11 h-11 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${
              saved
                ? "bg-green-500/20 border-green-400/30 text-green-300"
                : "bg-black/30 border-white/10"
            }`}
          >
            {saved ? (
              <Sparkles size={20} />
            ) : (
              <Save size={19} />
            )}
          </button>
        </div>

        {/* =====================================================
            HUMANOID PET
        ====================================================== */}

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <HumanoidPet
            pet={pet}
            selectedPet={selectedPet}
            selectedSkin={selectedSkin}
            selectedHair={selectedHair}
            selectedEyes={selectedEyes}
            selectedOutfit={selectedOutfit}
            selectedAccessory={selectedAccessory}
          />
        </div>

        {/* Floor */}
        <div className="absolute bottom-0 left-0 right-0 h-[25%] bg-black/20 border-t border-white/5" />

        {/* =====================================================
            CUSTOMISER
        ====================================================== */}

        <div className="absolute bottom-0 left-0 right-0 z-20">
          <div className="bg-[#111113]/95 backdrop-blur-xl border-t border-white/10">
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
            <div className="h-44 overflow-x-auto overflow-y-hidden custom-scroll px-4 py-4">
              {/* PET */}
              {tab === "pet" && (
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-widest text-gray-600 font-bold">
                    Animal parts
                  </p>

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
                </div>
              )}

              {/* STYLE */}
              {tab === "style" && (
                <div className="space-y-5">
                  <OptionSection title="Skin">
                    <OptionRow
                      items={SKINS}
                      selected={pet.skin}
                      onSelect={(id) =>
                        updatePet("skin", id)
                      }
                      renderItem={(item) => (
                        <>
                          <span
                            className="w-9 h-9 rounded-full border-2 border-white/20"
                            style={{
                              background:
                                item.colour,
                            }}
                          />

                          <span>{item.name}</span>
                        </>
                      )}
                    />
                  </OptionSection>

                  <OptionSection title="Hair">
                    <OptionRow
                      items={HAIR}
                      selected={pet.hair}
                      onSelect={(id) =>
                        updatePet("hair", id)
                      }
                      renderItem={(item) => (
                        <>
                          <span
                            className="w-9 h-9 rounded-full border-2 border-white/20"
                            style={{
                              background:
                                item.colour,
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
                          <div
                            className="w-9 h-9 rounded-xl"
                            style={{
                              background:
                                item.colour,
                            }}
                          />

                          <span>{item.name}</span>
                        </>
                      )}
                    />
                  </OptionSection>

                  <OptionSection title="Accessory">
                    <OptionRow
                      items={ACCESSORIES}
                      selected={pet.accessory}
                      onSelect={(id) =>
                        updatePet(
                          "accessory",
                          id
                        )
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
                  </OptionSection>

                  <OptionSection title="Eyes">
                    <OptionRow
                      items={EYES}
                      selected={pet.eyes}
                      onSelect={(id) =>
                        updatePet("eyes", id)
                      }
                      renderItem={(item) => (
                        <>
                          <span className="text-lg">
                            {item.eyes}
                          </span>

                          <span>{item.label}</span>
                        </>
                      )}
                    />
                  </OptionSection>
                </div>
              )}

              {/* ROOM */}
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

              {/* COLOURS */}
              {tab === "colours" && (
                <OptionRow
                  items={ROOM_COLOURS}
                  selected={pet.roomColour}
                  onSelect={(id) =>
                    updatePet(
                      "roomColour",
                      id
                    )
                  }
                  renderItem={(item) => (
                    <span
                      className="w-10 h-10 rounded-full border-2 border-white/20"
                      style={{
                        background:
                          item.colour,
                      }}
                    />
                  )}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Animation */}
      <style>{`
        @keyframes humanoidFloat {
          0%,
          100% {
            transform: translateY(0px);
          }

          50% {
            transform: translateY(-7px);
          }
        }

        @keyframes tailWag {
          0%,
          100% {
            transform: rotate(10deg);
          }

          50% {
            transform: rotate(25deg);
          }
        }

        @keyframes earBounce {
          0%,
          100% {
            transform: rotate(0deg);
          }

          50% {
            transform: rotate(-4deg);
          }
        }

        .mintza-humanoid {
          animation: humanoidFloat 3s ease-in-out infinite;
        }

        .mintza-tail {
          transform-origin: bottom left;
          animation: tailWag 1.8s ease-in-out infinite;
        }

        .mintza-ear {
          animation: earBounce 2.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

/* ============================================================
   HUMANOID PET
============================================================ */

function HumanoidPet({
  pet,
  selectedPet,
  selectedSkin,
  selectedHair,
  selectedEyes,
  selectedOutfit,
  selectedAccessory,
}) {
  const skin = selectedSkin.colour;
  const hair = selectedHair.colour;

  return (
    <div className="mintza-humanoid relative mt-[-70px] sm:mt-[-40px]">
      {/* Shadow */}
      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-36 h-6 rounded-full bg-black/40 blur-md" />

      {/* ======================================================
          TAIL
      ======================================================= */}

      <AnimalTail
        type={selectedPet.tail}
        colour={skin}
      />

      {/* ======================================================
          LEGS
      ======================================================= */}

      <div className="absolute bottom-0 left-[31px] w-12 h-24 rounded-b-[28px] rounded-t-xl bg-[#e8c8ad]">
        <div
          className="absolute inset-x-0 top-0 h-full rounded-b-[28px]"
          style={{
            background: skin,
          }}
        />

        <div className="absolute bottom-0 left-[-4px] w-16 h-7 rounded-full bg-black/20" />
      </div>

      <div className="absolute bottom-0 right-[31px] w-12 h-24 rounded-b-[28px] rounded-t-xl">
        <div
          className="absolute inset-0 rounded-b-[28px]"
          style={{
            background: skin,
          }}
        />

        <div className="absolute bottom-0 left-[-4px] w-16 h-7 rounded-full bg-black/20" />
      </div>

      {/* ======================================================
          BODY
      ======================================================= */}

      <div
        className="relative mx-auto mt-40 w-[150px] h-[145px] rounded-[45px] shadow-xl"
        style={{
          background:
            selectedOutfit.id === "none"
              ? skin
              : selectedOutfit.colour,
        }}
      >
        {/* Hoodie pocket */}
        {selectedOutfit.id === "hoodie" && (
          <div className="absolute bottom-7 left-1/2 -translate-x-1/2 w-14 h-8 rounded-b-2xl border-2 border-white/10" />
        )}

        {/* Jumper stripe */}
        {selectedOutfit.id === "jumper" && (
          <div className="absolute top-12 left-0 right-0 h-2 bg-white/10" />
        )}

        {/* Suit */}
        {selectedOutfit.id === "suit" && (
          <>
            <div className="absolute top-0 bottom-0 left-1/2 w-px bg-white/10" />

            <div className="absolute top-5 left-1/2 -translate-x-1/2 text-white/80 text-xs">
              ✦
            </div>
          </>
        )}

        {/* T-shirt logo */}
        {selectedOutfit.id === "tshirt" && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 text-white/70 text-lg">
            ✦
          </div>
        )}
      </div>

      {/* ======================================================
          ARMS
      ======================================================= */}

      <div
        className="absolute left-[-2px] top-[185px] w-10 h-28 rounded-full rotate-[15deg]"
        style={{
          background:
            selectedOutfit.id === "none"
              ? skin
              : selectedOutfit.colour,
        }}
      />

      <div
        className="absolute right-[-2px] top-[185px] w-10 h-28 rounded-full rotate-[-15deg]"
        style={{
          background:
            selectedOutfit.id === "none"
              ? skin
              : selectedOutfit.colour,
        }}
      />

      {/* ======================================================
          HEAD
      ======================================================= */}

      <div
        className="relative z-10 mx-auto mt-[-305px] w-[145px] h-[145px] rounded-[48%] shadow-2xl"
        style={{
          background: skin,
        }}
      >
        {/* Hair */}
        <Hair
          type={pet.hair}
          colour={hair}
        />

        {/* Animal ears */}
        <AnimalEars
          type={selectedPet.ear}
          colour={skin}
        />

        {/* Eyes */}
        <div className="absolute top-[66px] left-0 right-0 flex justify-center">
          <span
            className="text-[28px] tracking-[12px]"
            style={{
              color:
                selectedEyes.id === "excited"
                  ? "#493b5c"
                  : "#28242d",
            }}
          >
            {selectedEyes.eyes}
          </span>
        </div>

        {/* Nose */}
        <AnimalNose type={selectedPet.id} />

        {/* Mouth */}
        <div className="absolute top-[102px] left-0 right-0 flex justify-center">
          <span className="text-xl text-[#59404a]">
            ᴗ
          </span>
        </div>

        {/* Blush */}
        <div className="absolute top-[94px] left-[23px] w-5 h-2 rounded-full bg-pink-400/25" />

        <div className="absolute top-[94px] right-[23px] w-5 h-2 rounded-full bg-pink-400/25" />

        {/* Accessory */}
        {pet.accessory !== "none" && (
          <Accessory
            type={pet.accessory}
          />
        )}
      </div>

      {/* Name plate */}
      <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1.5 rounded-full bg-black/30 backdrop-blur-md border border-white/10">
        <span className="text-xs font-semibold">
          Your MintZa Pet 💙
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   ANIMAL EARS
============================================================ */

function AnimalEars({ type, colour }) {
  if (type === "bunny") {
    return (
      <>
        <div
          className="mintza-ear absolute -top-[55px] left-[10px] w-[40px] h-[82px] rounded-full rotate-[-16deg] border border-black/5"
          style={{
            background: colour,
          }}
        >
          <div className="absolute inset-2 rounded-full bg-pink-300/30" />
        </div>

        <div
          className="mintza-ear absolute -top-[55px] right-[10px] w-[40px] h-[82px] rounded-full rotate-[16deg] border border-black/5"
          style={{
            background: colour,
          }}
        >
          <div className="absolute inset-2 rounded-full bg-pink-300/30" />
        </div>
      </>
    );
  }

  if (type === "cat" || type === "fox") {
    return (
      <>
        <div
          className="absolute -top-[27px] left-[5px] w-[55px] h-[55px] rotate-[-15deg]"
          style={{
            background: colour,
            clipPath: "polygon(0 100%, 20% 0, 100% 100%)",
          }}
        >
          <div
            className="absolute inset-[10px]"
            style={{
              background:
                type === "fox"
                  ? "#d99068"
                  : "#f3a9b9",
              clipPath:
                "polygon(0 100%, 20% 0, 100% 100%)",
            }}
          />
        </div>

        <div
          className="absolute -top-[27px] right-[5px] w-[55px] h-[55px] rotate-[15deg]"
          style={{
            background: colour,
            clipPath:
              "polygon(0 100%, 80% 0, 100% 100%)",
          }}
        >
          <div
            className="absolute inset-[10px]"
            style={{
              background:
                type === "fox"
                  ? "#d99068"
                  : "#f3a9b9",
              clipPath:
                "polygon(0 100%, 80% 0, 100% 100%)",
            }}
          />
        </div>
      </>
    );
  }

  if (type === "dog") {
    return (
      <>
        <div
          className="absolute -top-[5px] left-[-20px] w-[58px] h-[75px] rounded-[55%] rotate-[-22deg] shadow-md"
          style={{
            background: colour,
          }}
        />

        <div
          className="absolute -top-[5px] right-[-20px] w-[58px] h-[75px] rounded-[55%] rotate-[22deg] shadow-md"
          style={{
            background: colour,
          }}
        />
      </>
    );
  }

  return (
    <>
      <div
        className="absolute -top-[22px] left-[5px] w-[45px] h-[45px] rounded-full"
        style={{
          background: colour,
        }}
      />

      <div
        className="absolute -top-[22px] right-[5px] w-[45px] h-[45px] rounded-full"
        style={{
          background: colour,
        }}
      />
    </>
  );
}

/* ============================================================
   ANIMAL NOSE
============================================================ */

function AnimalNose({ type }) {
  const noseColour =
    type === "fox"
      ? "#4a2731"
      : type === "cat"
      ? "#d58b9e"
      : type === "dog"
      ? "#3c3031"
      : "#6d4b55";

  return (
    <div
      className="absolute top-[94px] left-1/2 -translate-x-1/2 w-3 h-2.5 rounded-full"
      style={{
        background: noseColour,
      }}
    />
  );
}

/* ============================================================
   TAIL
============================================================ */

function AnimalTail({ type, colour }) {
  if (type === "round") {
    return (
      <div
        className="absolute z-0 right-[-34px] bottom-[70px] w-12 h-12 rounded-full border-4 border-black/5"
        style={{
          background: colour,
        }}
      />
    );
  }

  if (type === "cat") {
    return (
      <div
        className="mintza-tail absolute z-0 right-[-43px] bottom-[78px] w-20 h-5 rounded-full rotate-[20deg]"
        style={{
          background: colour,
        }}
      />
    );
  }

  if (type === "dog") {
    return (
      <div
        className="mintza-tail absolute z-0 right-[-34px] bottom-[78px] w-16 h-10 rounded-[70%] rotate-[35deg]"
        style={{
          background: colour,
        }}
      />
    );
  }

  return (
    <div
      className="mintza-tail absolute z-0 right-[-40px] bottom-[68px] w-20 h-14 rounded-[80%] rotate-[20deg]"
      style={{
        background: colour,
      }}
    />
  );
}

/* ============================================================
   HAIR
============================================================ */

function Hair({ colour }) {
  return (
    <div
      className="absolute -top-[20px] left-1/2 -translate-x-1/2 w-[135px] h-[65px] rounded-t-[70px] rounded-b-[35px]"
      style={{
        background: colour,
      }}
    >
      <div
        className="absolute -bottom-5 left-4 w-8 h-10 rounded-full"
        style={{
          background: colour,
        }}
      />

      <div
        className="absolute -bottom-4 right-5 w-8 h-9 rounded-full"
        style={{
          background: colour,
        }}
      />
    </div>
  );
}

/* ============================================================
   ACCESSORIES
============================================================ */

function Accessory({ type }) {
  if (type === "glasses") {
    return (
      <div className="absolute top-[58px] left-1/2 -translate-x-1/2 flex items-center gap-1">
        <div className="w-11 h-8 rounded-full border-2 border-black/50" />
        <div className="w-3 h-1 bg-black/50" />
        <div className="w-11 h-8 rounded-full border-2 border-black/50" />
      </div>
    );
  }

  if (type === "sunglasses") {
    return (
      <div className="absolute top-[58px] left-1/2 -translate-x-1/2 flex items-center gap-1">
        <div className="w-12 h-7 rounded-xl bg-black/80 border border-white/20" />
        <div className="w-2 h-1 bg-black" />
        <div className="w-12 h-7 rounded-xl bg-black/80 border border-white/20" />
      </div>
    );
  }

  if (type === "headphones") {
    return (
      <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-[155px] h-[125px] rounded-[50%] border-[7px] border-purple-400/80" />
    );
  }

  if (type === "crown") {
    return (
      <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-4xl">
        👑
      </div>
    );
  }

  if (type === "bow") {
    return (
      <div className="absolute -top-5 right-[-12px] text-3xl">
        🎀
      </div>
    );
  }

  return null;
}

/* ============================================================
   TAB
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
      className={`flex-1 py-3 flex flex-col items-center gap-1 transition-colors ${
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
        <div className="w-5 h-0.5 rounded-full bg-blue-400" />
      )}
    </button>
  );
}

/* ============================================================
   OPTION SECTION
============================================================ */

function OptionSection({ title, children }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-gray-600 font-bold mb-2">
        {title}
      </p>

      {children}
    </div>
  );
}

/* ============================================================
   OPTION ROW
============================================================ */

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
            className={`relative flex-shrink-0 min-w-[82px] h-24 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${
              active
                ? "bg-blue-500/15 border-blue-400/50 scale-[1.02]"
                : "bg-white/[0.03] border-white/5 hover:bg-white/[0.06]"
            }`}
          >
            {renderItem(item)}

            {active && (
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-400" />
            )}
          </button>
        );
      })}
    </div>
  );
}
