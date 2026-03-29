"use client";

import { useState, useEffect } from "react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRef } from "react";
import html2canvas from "html2canvas";

type Item = {
  id: string;
  type: "song" | "mc" | "encore";
  name?: string;
  performers?: Performer[];

};

type Performer = {
  id: string;
  name: string;
  image?: string;// baase64 or URL
};

function SortableItem({
  item,
  index,
  songNumber,
  onDelete,
}: {
  item: Item;
  index: number;
  songNumber: number;
  onDelete: (index: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li ref={setNodeRef} style={style} className="border-b py-2 flex justify-between">
      <div className="flex items-center gap-2">
        {/**ドラッグハンドル */}
        <span {...attributes}{...listeners} className="cursor-grab">≡</span>
        {/**中身 */}
        <div className="flex-1 min-w-0 break-words">
          {item.type === "song" && (
            <>
              {songNumber}. {item.name}
              {item.performers && item.performers.length > 0 && (
                <div className="text-sm text-[#6b7280]">
                  {item.performers.map(p => p.name).join("/")}
                </div>
              )}</>
          )}
          {item.type === "mc" && "---MC---"}
          {item.type === "encore" && "---ENCORE---"}
        </div>
      </div>
      <button onClick={() => onDelete(index)} className="text-[#ff0000] shrink-0">削除</button>
    </li>
  );
}

function PerformerCard({
  performer,
  onChange,
  onDelete,
}: {
  performer: Performer;
  onChange: (p: Performer) => void;
  onDelete?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative flex flex-col items-center gap-2 border p-3 rounded-lg w-32 m-2">

      {/**画像エリア */}
      <div className="w-24 h-24 bg-[#f3f4f6] rounded-md flex items-center justify-center cursor-pointer overflow-hidden"
        onClick={() => fileInputRef.current?.click()}>
        {performer.image ? (
          <img src={performer.image} crossOrigin="anonymous" className="w-full h-full object-cover" />
        ) : (
          <span className="text-[#6b7280] text-sm"></span>
        )}
      </div>

      {/**ファイルinput（隠す） */}
      <input type="file" accept="image/*" ref={fileInputRef} className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            onChange({ ...performer, image: reader.result as string });
          };
          reader.readAsDataURL(file);
        }} />

      {/**名前 */}
      <input className="border p-1 w-full text-sm" placeholder="名前" value={performer.name}
        onChange={(e) => {
          onChange({ ...performer, name: e.target.value })
        }} />

      {/**削除 */}
      {onDelete && (
        <button onClick={onDelete} className="absolute top-0.5 right-1 text-[#ff0000] text-xs">×</button>
      )}
    </div>
  );
}
export default function Home() {
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [input, setInput] = useState("");
  const [soloArtist, setSoloArtist] = useState<Performer>({ name: "", image: "", id: crypto.randomUUID() });
  const [guests, setGuests] = useState<Performer[]>([{ name: "", image: "", id: crypto.randomUUID() }]);
  const [members, setMembers] = useState<Performer[]>([{ name: "", image: "", id: crypto.randomUUID() }]);
  const [selectedMembers, setSelectedMembers] = useState<Performer[]>([]);
  const [mode, setMode] = useState<"solo" | "group">("solo");
  const [isCapturing, setIsCapturing] = useState(false);

  const handleModeChange = (nextMode: "solo" | "group") => {
    if (mode === nextMode) return;

    const hasData =
      items.length > 0 ||
      title ||
      soloArtist.name !== "" ||
      guests.some(g => g.name !== "") ||
      members.some(m => m.name !== "");

    if (hasData) {
      const ok = window.confirm("セトリをリセットして切り替えますか？");
      if (!ok) return;
    }

    //リセット
    setTitle("");
    setItems([]);
    setMembers([{ name: "", image: "", id: crypto.randomUUID() }]);
    setSelectedMembers([]);
    setSoloArtist({ name: "", image: "", id: crypto.randomUUID() });
    setGuests([{ name: "", image: "", id: crypto.randomUUID() }]);

    //切り替え
    setMode(nextMode);
  }

  const addSong = () => {
    if (!input) return;

    const performers = [...selectedMembers]
    setItems([...items, { id: crypto.randomUUID(), type: "song", name: input, performers, },]);
    setInput("");
    setSelectedMembers([]);

    inputRef.current?.focus();
  };

  const addMC = () => {
    setItems([...items, { id: crypto.randomUUID(), type: "mc" }]);
    setInput("");
  }

  const addEncore = () => {
    setItems([...items, { id: crypto.randomUUID(), type: "encore" }]);
  };

  const deleteItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);

    setItems(arrayMove(items, oldIndex, newIndex));
  }


  const toggleMember = (member: Performer) => {
    const exists = selectedMembers.some(m => m.id === member.id);
    if (exists) {
      setSelectedMembers(selectedMembers.filter((m) => m.id !== member.id));
    } else {
      setSelectedMembers([...selectedMembers, member]);
    }
  };

  const inputRef = useRef<HTMLInputElement>(null);

  const saveData = () => {
    const data = {
      title, items, members, soloArtist, guests, mode,
    };
    localStorage.setItem("setlist", JSON.stringify(data));
  };

  const resetData = () => {
    localStorage.removeItem("setlist");

    setTitle("");
    setItems([]);
    setMembers([{ name: "", image: "", id: crypto.randomUUID() }]);
    setSelectedMembers([]);
    setSoloArtist({ name: "", image: "", id: crypto.randomUUID() });
    setGuests([{ name: "", image: "", id: crypto.randomUUID() }]);
    setMode("solo");
  }
  const captureRef = useRef<HTMLDivElement>(null);

  const handleSaveImage = async () => {
    if (!captureRef.current) return;
    const canvas = await html2canvas(captureRef.current, {
      useCORS: true, allowTaint: true, logging: true,
    });

    const link = document.createElement("a");
    link.download = "setlist.png";
    link.href = canvas.toDataURL();
    link.click();
  }


  useEffect(() => {
    const saved = localStorage.getItem("setlist");
    if (saved) {
      const data = JSON.parse(saved);
      setTitle(data.title || "");
      setItems(
        (data.items || []).map((item: any) => ({
          ...item, performers: item.performers || [],
        }))
      );
      setMembers(data.members || [{ name: "", image: "", id: crypto.randomUUID() }]);
      setSoloArtist(data.soloArtist || { name: "", image: "", id: crypto.randomUUID() });
      setGuests(data.guests || [{ name: "", image: "", id: crypto.randomUUID() }]);
      setMode(data.mode || "solo");
    }
  }, [])

  return (
    <div className="bg-[#54494B] p-6 mx-auto max-w-xl w-full">
      <h1 className="text-xl font-bold mb-4 text-center">偽造セトリ作成</h1>
      <p className="text-xs mb-4 justify-center">推しのライブのセットリストを妄想したり、自分や身内のカラオケ曲を入れたり、配信ライブや歌枠の記録として使ったりできます。すべて嘘です。</p>

      {/**タブ切り替え */}
      <div className="flex gap-1 text-[#7E8287]">
        <button onClick={(() => handleModeChange("solo"))}
          className={`px-4 py-2 rounded-t-lg flex-1
            ${mode === "solo" ? "bg-[#ffffff]  font-bold" : "bg-[#f3f4f6] shadow-inner"
            }`}>ソロ</button>
        <button onClick={(() => handleModeChange("group"))}
          className={`px-4 py-2 rounded-t-lg flex-1 
            ${mode === "group" ? "bg-[#ffffff]  font-bold" : "bg-[#f3f4f6] shadow-inner"
            }`}>グループ</button>
      </div>

      <div ref={captureRef} className="bg-[#ffffff] p-6 space-y-4 text-[#7E8287]">
        {/* タイトル */}
        <input className="border border-[#9DA39A] p-2 w-full" placeholder="ライブタイトル" value={title}
          onChange={(e) => setTitle(e.target.value)} />

        {/**演者 */}
        {mode === "solo" && (
          <>
            {/**メイン演者 */}
            <div className="flex justify-center">
              <PerformerCard
                performer={soloArtist}
                onChange={setSoloArtist} />
            </div>
            {/**ゲスト演者 */}

            <div className="w-full">
              <div className="flex gap-2 items-center">
                <p className="">ゲスト</p>
                <button className="w-7 h-7 border rounded-full flex items-center justify-center"
                  onClick={() =>
                    setGuests([...guests, { name: "", image: "", id: crypto.randomUUID() }])} >+</button>
              </div>

              <div className="grid grid-cols-2 gap-3 justify-items-center">
                {guests.map((g, i) => (
                  <PerformerCard
                    key={g.id}
                    performer={g}
                    onChange={(newP) => {
                      const newGuests = [...guests];
                      newGuests[i] = newP;
                      setGuests(newGuests);
                    }}
                    onDelete={() => {
                      const newGuests = guests.filter((_, idx) => idx !== i);
                      setGuests(newGuests.length ? newGuests : [{ name: "", image: "", id: crypto.randomUUID() }]);
                    }}
                  />
                ))}
              </div>


            </div>
          </>
        )}

        {mode === "group" && (
          <>
            {/**メンバー */}

            <div className="w-full">
              <div className="flex gap-2 mt-2 items-center">
                <p className="">メンバー</p>
                <button className="w-7 h-7 border rounded-full flex items-center justify-center"
                  onClick={() =>
                    setMembers([...members, { name: "", image: "", id: crypto.randomUUID() }])} >+</button>
              </div>
              <div className="grid grid-cols-2 gap-3 m-3 justify-items-center">
                {members.map((m, i) => (
                  <PerformerCard
                    key={m.id}
                    performer={m}
                    onChange={(newP) => {
                      const newMembers = [...members];
                      newMembers[i] = newP;
                      setMembers(newMembers);
                    }}
                    onDelete={() => {
                      const newMembers = members.filter((_, idx) => idx !== i);
                      setMembers(newMembers.length ? newMembers : [{ name: "", image: "", id: crypto.randomUUID() }]);
                    }}
                  />
                ))}

              </div>
            </div>
          </>
        )}

        {/**セトリ表示 */}
        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <ul>
              {items.map((item, index) => {
                const songNumber = items.slice(0, index).filter((i) => i.type === "song").length + 1;

                return (<SortableItem
                  key={item.id}
                  item={item}
                  index={index}
                  songNumber={songNumber}

                  onDelete={deleteItem} />
                );
              })}
            </ul>
          </SortableContext>
        </DndContext>
      </div>

      <div className="bg-[#ffffff] rounded-b-lg pt-0 p-6 space-y-4 text-[#7E8287]">

        {/**入力 */}
        <div className="border-b py-2 items-center">
          <div className="mb-2 flex gap-2">
            <button onClick={addSong} disabled={!input} className={`text-x1 ${input ? "text-blue-500" : "text-[#d1d5db]"}`}>+</button>
            <input ref={inputRef} className="flex-1 outline-none" placeholder="曲名を入力..." value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSong();
                }
              }} />
          </div>

          {/**演者選択 */}
          <div className="flex flex-wrap gap-2 items-center">
            {mode === "solo" && (
              <>
                {soloArtist.name && (
                  <label className="gap-1">
                    <input type="checkbox" checked={selectedMembers.some(sm => sm.id === soloArtist.id)} onChange={() => toggleMember(soloArtist)} />
                    {soloArtist.name}
                  </label>)}
                {guests.filter(g => g.name).map((g, i) => (
                  <label key={g.id} className="gap-1">
                    <input type="checkbox" checked={selectedMembers.some(sm => sm.id === g.id)} onChange={() => toggleMember(g)} />{g.name}
                  </label>))}
              </>
            )}
            {mode === "group" && (
              <>
                {members.filter(m => m.name).map((m, i) => (
                  <label key={m.id} className="gap-1">
                    <input type="checkbox" checked={selectedMembers.some(sm => sm.id === m.id)} onChange={() => toggleMember(m)} />{m.name}
                  </label>))}
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={addMC} className="bg-[#B98389] text-[#ffffff]  px-3">MCを追加</button>
          <button onClick={addEncore} className="bg-[#B98389] text-[#ffffff]  px-3">ENCOREを追加</button>
        </div>

        {/**保存・画像を保存・リセットボタン */}
        <div className="flex gap-2">
          <button onClick={saveData} className="bg-[#54494b]  text-[#ffffff]  px-4 py-2 mt-4">保存
          </button>
          <button onClick={handleSaveImage} className="bg-[#54494b]  text-[#ffffff]  px-4 py-2 mt-4">画像を保存</button>
          <button onClick={resetData} className="bg-[#DB2955] text-[#ffffff]  px-4 py-2 mt-4">新規作成</button>
        </div>
      </div>
    </div>

  );
}