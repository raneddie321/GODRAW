"use client";

import { useState } from "react";
import { Smile } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const CATEGORIES: { name: string; icon: string; emojis: string }[] = [
  {
    name: "Smileys",
    icon: "😀",
    emojis:
      "😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫡 🤭 🫢 🤫 🤥 😶 😐 😑 😬 🙄 😯 😦 😧 😮 😲 🥱 😴 🤤 😪 😵 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🤑 🤠 😈 👻 💀 🤖 🎃 😺 😸 😹 😻",
  },
  {
    name: "Gestures",
    icon: "👍",
    emojis:
      "👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 💪 🦾 🧠 👀 👁️ 👄 💋 🫂 👶 🧒 👦 👧 🧑 👱 👨 👩 🧔 👴 👵 🙋 🙆 🙅 🤷 🤦 💁 🙇",
  },
  {
    name: "Hearts",
    icon: "❤️",
    emojis:
      "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 ❤️‍🩹 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ♥️ 💌 💯 💢 💥 💫 💦 💨 🕳️ 💬 👁️‍🗨️ 🗨️ 💭 💤",
  },
  {
    name: "Nature",
    icon: "🐶",
    emojis:
      "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🐺 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🐙 🐬 🐳 🦈 🌵 🎄 🌲 🌴 🌱 🌿 🍀 🍁 🍂 🌷 🌹 🌺 🌸 🌼 🌻 🌞 🌝 🌚 🌙 ⭐ 🌟 ✨ ⚡ 🔥 🌈 ☀️ ⛅ ☁️ 🌧️ ⛈️ ❄️ ☃️ 🌊",
  },
  {
    name: "Food",
    icon: "🍕",
    emojis:
      "🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🥦 🌽 🥕 🥐 🍞 🥖 🧀 🥚 🍳 🥞 🧇 🥓 🍔 🍟 🍕 🌭 🥪 🌮 🌯 🥗 🍝 🍜 🍣 🍱 🥟 🍦 🍰 🎂 🧁 🍫 🍬 🍭 🍩 🍪 ☕ 🍵 🧋 🥤 🍺 🍻 🥂 🍷 🍸 🍹",
  },
  {
    name: "Activity",
    icon: "⚽",
    emojis:
      "⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🥋 ⛳ ⛸️ 🎿 🏂 🏋️ 🤸 🚴 🏊 🧘 🏆 🥇 🥈 🥉 🏅 🎖️ 🎗️ 🎫 🎟️ 🎪 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 🎲 ♟️ 🎯 🎳 🎮 🧩 🚗 ✈️ 🚀 🛸 🚲 ⛵ 🏖️ 🏝️ 🏔️ 🏠 🏙️ 🌍",
  },
  {
    name: "Objects",
    icon: "💡",
    emojis:
      "⌚ 📱 💻 ⌨️ 🖥️ 🖨️ 🖱️ 💾 📷 📸 📹 🎥 📞 ☎️ 📺 📻 ⏰ ⏳ 💡 🔦 🕯️ 💸 💵 💰 💳 💎 ⚖️ 🔧 🔨 🛠️ ⚙️ 🔫 💣 🔪 🛡️ 🔮 💊 💉 🧬 🧪 🌡️ 🧹 🧺 🧻 🚿 🛁 🔑 🗝️ 🚪 🛋️ 🛏️ 🎁 🎈 🎉 🎊 ✉️ 📩 📦 📝 📁 📅 📌 📎 ✂️ 🔒 🔓",
  },
  {
    name: "Symbols",
    icon: "✅",
    emojis:
      "✅ ☑️ ✔️ ❌ ❎ ➕ ➖ ➗ ✖️ ♾️ ‼️ ⁉️ ❓ ❔ ❕ ❗ 〰️ ⚠️ 🚫 ⛔ 📛 🔞 🆗 🆕 🆒 🆓 🆙 🔝 🔜 🔙 ♻️ ⚜️ 🔰 ⭕ 🟢 🟡 🔴 🔵 🟣 ⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 ⬛ ⬜ ▶️ ⏸️ ⏹️ ⏺️ ⏭️ 🔀 🔁 🔂 ➡️ ⬅️ ⬆️ ⬇️ 🔃 🎵 🎶 💲 ©️ ®️ ™️",
  },
];

const RECENT_KEY = "godraw:recent-emoji";

function loadRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function EmojiPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);

  const pick = (e: string) => {
    onPick(e);
    const next = [e, ...recent.filter((r) => r !== e)].slice(0, 24);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const tabs = recent.length ? [{ name: "Recent", icon: "🕘", emojis: recent.join(" ") }, ...CATEGORIES] : CATEGORIES;
  const current = tabs[Math.min(tab, tabs.length - 1)];

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setRecent(loadRecent());
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="text-muted-foreground rounded-full" aria-label="Emoji">
          <Smile className="size-6" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-[340px] p-0">
        <div className="flex gap-0.5 border-b px-1.5 pt-1.5">
          {tabs.map((c, i) => (
            <button
              key={c.name}
              type="button"
              title={c.name}
              onClick={() => setTab(i)}
              className={cn(
                "flex-1 cursor-pointer rounded-t-md border-b-2 border-transparent py-1.5 text-lg transition-colors hover:bg-accent",
                current.name === c.name && "border-primary bg-accent/60",
              )}
            >
              {c.icon}
            </button>
          ))}
        </div>
        <div className="text-muted-foreground px-3 pt-2 text-xs font-medium">{current.name}</div>
        <div className="thin-scrollbar grid h-64 grid-cols-8 content-start gap-0.5 overflow-y-auto p-2">
          {current.emojis
            .split(" ")
            .filter(Boolean)
            .map((e, i) => (
              <button
                key={`${e}-${i}`}
                type="button"
                onClick={() => pick(e)}
                className="flex aspect-square cursor-pointer items-center justify-center rounded-md text-2xl transition-transform hover:scale-110 hover:bg-accent"
              >
                {e}
              </button>
            ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
