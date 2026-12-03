// 지금 상태를 보고 어떤 화면을 보여 줄지 고른다.
import { useEffect, useMemo, useState } from "react";
import { groupName, isHostOf } from "../domain/room.js";
import { useServices } from "./services.js";
import { useAuth, useHostMode, usePoster, useRoomData } from "./hooks.js";
import { CRYPTO_FAIL } from "./messages.js";
import { Header, Loading, Msg, Poster } from "./components.jsx";
import { HomeView } from "./views/HomeView.jsx";
import { JoinView, LockedView, NoRoomView, RevealView, WaitView } from "./views/GuestViews.jsx";
import { HostDeniedView, HostView } from "./views/HostView.jsx";

const HOME_TITLE = "우리의 마니또 뽑기";
const JOIN_SUBTITLE = "이름만 넣으면 참가 끝!";
const BIG_POSTER = { visible: true, small: false };
const NO_POSTER = { visible: false };

export function App() {
  const { roomId, guest, cryptoReady } = useServices();
  const auth = useAuth();
  const uid = auth.uid;
  const hostMode = useHostMode();
  const { room, members, draw, failed } = useRoomData(uid);
  const posterSrc = usePoster(room);
  const [draftPoster, setDraftPoster] = useState(null); // 새 방 만들기에서 고른 사진(아직 저장 전)
  const [opened, setOpened] = useState(false);
  const [typedKey, setTypedKey] = useState(null);

  // 결과가 바뀌면(다시 뽑기) 봉투를 다시 닫는다.
  const drawKey = JSON.stringify(draw?.entries ?? null);
  useEffect(() => { setOpened(false); }, [drawKey]);

  const guestView = useMemo(
    () => (room && draw !== undefined && !hostMode ? guest.resolveView({ uid, room, members, draw, typedKey }) : null),
    [guest, uid, room, members, draw, typedKey, hostMode],
  );

  const title = roomId && room ? `${groupName(room)}의 마니또 뽑기` : HOME_TITLE;
  useEffect(() => { document.title = title; }, [title]);

  const screen = pickScreen();
  const globalErr = !cryptoReady ? CRYPTO_FAIL
    : auth.failed ? "접속하지 못했어요. 잠시 뒤에 새로고침해 주세요."
      : failed ? "연결이 끊겼어요. 인터넷 연결을 확인하고 새로고침해 주세요." : "";

  return (
    <>
      <Poster {...screen.poster} src={roomId ? posterSrc : draftPoster} />
      <Header title={title} subtitle={screen.subtitle} />
      <Msg>{globalErr}</Msg>
      {screen.body}
    </>
  );

  function pickScreen() {
    const loading = { poster: BIG_POSTER, subtitle: JOIN_SUBTITLE, body: <Loading /> };
    if (!uid) return loading;
    if (!roomId) return { poster: BIG_POSTER, subtitle: "새 방을 만들고 링크를 단톡방에 올려 주세요", body: <HomeView auth={auth} poster={draftPoster} onPoster={setDraftPoster} /> };
    if (room === undefined) return loading;
    return hostMode ? hostScreen() : guestScreen();
  }

  function hostScreen() {
    if (!room) return { poster: NO_POSTER, subtitle: "방장 화면", body: <NoRoomView /> };
    if (!isHostOf(room, uid)) return { poster: NO_POSTER, subtitle: "방장 화면", body: <HostDeniedView auth={auth} /> };
    return {
      poster: NO_POSTER,
      subtitle: "방장 화면 · 참가 현황이 실시간으로 보여요",
      body: <HostView auth={auth} room={room} members={members} posterSrc={posterSrc} />,
    };
  }

  function guestScreen() {
    if (!room) return { poster: BIG_POSTER, subtitle: JOIN_SUBTITLE, body: <NoRoomView /> };
    if (!guestView) return { poster: BIG_POSTER, subtitle: JOIN_SUBTITLE, body: <Loading /> };
    const v = guestView;
    switch (v.kind) {
      case "reveal":
        return {
          poster: { visible: opened, small: true },
          subtitle: `${v.hit.giver}님 앞으로 봉투가 도착했어요!`,
          body: <RevealView hit={v.hit} room={room} opened={opened} onOpen={() => setOpened(true)} />,
        };
      case "locked":
        return {
          poster: BIG_POSTER,
          subtitle: "봉투가 도착했어요!",
          body: <LockedView joined={v.joined} draw={draw} onUnlock={setTypedKey} />,
        };
      case "wait":
        return {
          poster: BIG_POSTER,
          subtitle: "방장이 뽑을 때까지 기다려 주세요",
          body: <WaitView uid={uid} me={v.me} keyCode={v.keyCode} canRename={v.canRename} members={members} />,
        };
      default:
        return {
          poster: BIG_POSTER,
          subtitle: v.open ? JOIN_SUBTITLE : "지금은 참가를 받지 않아요",
          body: <JoinView uid={uid} me={v.me} open={v.open} members={members} />,
        };
    }
  }
}
