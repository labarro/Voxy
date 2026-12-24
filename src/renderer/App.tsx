import { MediaGallery } from "./components/MediaGallery";
import { version as appVersion } from "../../package.json";
import { callStageLabels, deadline } from "../services/webrtc/callDiagnostics";
import { NotificationCenter } from "./components/NotificationCenter";
import { useNotifications } from "./hooks/useNotifications";
import { Friends } from "./components/Friends";
import { memberRoles, nicknameColor } from "../shared/identity";
import { RoleBadges } from "./components/Roles";
import {
  themes,
  KuromiMark,
  themeVariables,
} from "./components/Personalization";
import { MAX_PARTICIPANTS } from "../shared/constants";
import { PTT_KEYS } from "../shared/preferences";
import { Avatar, AvatarImages, AvatarMotion } from "./components/Avatar";
import { ParticipantStatus } from "./components/ParticipantStatus";
import { Chat } from "./components/Chat";
import { ParticipantMenu } from "./components/ParticipantMenu";
import { ProfileForm } from "./components/ProfileForm";
import { ShareForm } from "./components/ShareForm";
import { ServerManager } from "./components/ServerManager";
import { Home } from "./components/Home";
import { ServerRail, type AppPage } from "./components/ServerRail";
import { Presence, presenceLabels } from "./components/Presence";
import { DirectList, DirectConversation } from "./components/DirectMessages";
import { useSavedRooms } from "./hooks/useSavedRooms";
import { useInbox } from "./hooks/useInbox";
import {
  findConversation,
  conversation,
  unreadTotal,
  type DirectTarget,
} from "./directThreads";
import { ReleaseChannel } from "./components/ReleaseChannel";
import { RemoteUpdate } from "./components/RemoteUpdate";
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { RoomBoundary } from "./room3d/RoomBoundary";
const RoomView = lazy(() => import("./room3d/RoomView"));
const AvatarCreator = lazy(() => import("./room3d/AvatarCreator"));
import {
  AudioLines,
  PersonStanding,
  Plus,
  Hash,
  Volume2,
  Headphones,
  HeadphoneOff,
  Settings,
  MonitorUp,
  MonitorOff,
  MonitorPlay,
  PhoneOff,
  LogIn,
  Radio,
  Copy,
  MoreHorizontal,
  Send,
  Users,
  Trash2,
  Pencil,
  Network,
  LogOut,
  Video,
  VideoOff,
  Megaphone,
  MessageCircle,
  Bell,
  Search,
  X,
  Activity,
  SignalHigh,
  UserPlus,
  PanelRightOpen,
  PanelRightClose,
} from "lucide-react";
import type {
  RoomState,
  Profile,
  HostInfo,
  Command,
  Source,
  Channel,
  ReleaseNotes,
} from "../shared/types";
import {
  VoiceEngine,
  qualities,
  type VoiceView,
  type Quality,
} from "../services/webrtc/engine";
import { Modal } from "./components/Modal";
import { TooltipLayer } from "./components/Tooltip";
import { CallDock } from "./components/CallDock";
import { MembersPanel } from "./components/MembersPanel";
const empty: RoomState = {
  servers: [],
  channels: [],
  participants: [],
  messages: [],
};

type Dialog =
  | "host"
  | "join"
  | "profile"
  | "avatar"
  | "share"
  | "server"
  | "channel"
  | "manage"
  | "diagnostics"
  | "camera"
  | null;
export function App() {
  const notificationCenter = useNotifications();
  const [locatedMessage, setLocatedMessage] = useState<{
    channelId?: string;
    peer?: string;
    scope?: string;
    id: string;
  }>();
  const notificationConnecting = useRef("");
  const [audioNotice, setAudioNotice] = useState("");
  const [roomMode, setRoomMode] = useState(false);
  const [membersOpen, setMembersOpen] = useState(true);
  const [channelQuery, setChannelQuery] = useState("");
  const [profileSection, setProfileSection] = useState("Conta");
  const [roomPrompt, setRoomPrompt] = useState(false);
  const [tvSource, setTvSource] = useState<string | null>(null);
  const [pipActive, setPipActive] = useState(false);
  const [page, setPage] = useState<AppPage>("home");
  const [background, setBackground] = useState(false);
  const saved = useSavedRooms();
  const { inbox, notice, clearNotice, error: inboxError } = useInbox();
  const [directTarget, setDirectTarget] = useState<DirectTarget | null>(null);
  const [watchCamera, setWatchCamera] = useState<string | null>(null);
  // Remote screens the viewer explicitly chose to watch. A share that just
  // started is only "available" until the viewer opts in here.
  const [watching, setWatching] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [cameraDevice, setCameraDevice] = useState("");
  const pendingServer = useRef<string | null>(null);
  const [notes, setNotes] = useState<ReleaseNotes | null>(null);
  const [profile, setProfile] = useState<Profile>(),
    [room, setRoom] = useState<RoomState>(empty),
    [selfId, setSelfId] = useState(""),
    [status, setStatus] = useState("disconnected");
  const [serverId, setServerId] = useState(""),
    [channelId, setChannelId] = useState(""),
    [dialog, setDialog] = useState<Dialog>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [name, setName] = useState(""),
    [kind, setKind] = useState<"text" | "voice">("voice"),
    [invite, setInvite] = useState(""),
    [hostInfo, setHostInfo] = useState<HostInfo>(),
    [addresses, setAddresses] = useState<string[]>([]),
    [address, setAddress] = useState("127.0.0.1"),
    [port, setPort] = useState(43120);
  const [muted, setMuted] = useState(false),
    [deafened, setDeafened] = useState(false),
    [watch, setWatch] = useState<string | null>(null),
    [sources, setSources] = useState<Source[]>([]),
    [source, setSource] = useState(""),
    [quality, setQuality] = useState<Quality>("720p30"),
    [systemAudio, setSystemAudio] = useState(false),
    [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [participantAudio, setParticipantAudio] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const restoreVoice = useRef<string | null>(null);
  const joinedCalls = useRef(new Set<string>());
  const [reconnectMessage, setReconnectMessage] = useState("");
  const [media, setMedia] = useState<VoiceView>({
    streams: new Map(),
    speaking: new Set(),
    diagnostics: [],
    sharing: false,
    error: "",
  });
  const latest = useRef({ room, selfId, status, muted, deafened });
  latest.current = { room, selfId, status, muted, deafened };
  useEffect(() => {
    const theme = themes[profile?.theme || "voxy"];
    const root = document.documentElement;
    root.dataset.lowResource = String(!!profile?.lowResourceMode);
    root.dataset.theme = profile?.theme || "voxy";
    for (const [key, value] of Object.entries(themeVariables(profile || {})))
      root.style.setProperty(key, String(value));
    void window.voxy
      .titlebarTheme(theme.base, theme.ink)
      .catch((e) => setError(e.message));
  }, [profile?.theme, profile?.accentColor, profile?.lowResourceMode]);
  useEffect(() => {
    void window.voxy
      .pauseVoiceShortcuts(dialog === "profile" || dialog === "avatar")
      .catch((e) => setError(e.message));
    return () => {
      void window.voxy.pauseVoiceShortcuts(false).catch(() => {});
    };
  }, [dialog]);
  useEffect(() => {
    if (!audioNotice) return;
    const timer = setTimeout(() => setAudioNotice(""), 2200);
    return () => clearTimeout(timer);
  }, [audioNotice]);
  const effectiveMuted = useRef(false);
  const joining = useRef(false);
  const joinAbort = useRef<AbortController | null>(null);
  const [pendingVoice, setPendingVoice] = useState<Channel | null>(null);
  const [failedVoice, setFailedVoice] = useState<Channel | null>(null);
  const [engine] = useState(
    () =>
      new VoiceEngine(
        (s) => window.voxy.signal(s),
        setMedia,
        (sharing) => {
          const l = latest.current;
          if (
            l.status === "connected" &&
            l.room.participants.some((p) => p.id === l.selfId && p.channelId)
          )
            void window.voxy
              .command({
                type: "status",
                microphoneState: engine.microphoneState(),
                muted: effectiveMuted.current,
                deafened: l.deafened,
                sharing,
              })
              .catch((e) => setError(e.message));
        },
        (muted) => {
          effectiveMuted.current = muted;
          const l = latest.current;
          const me = l.room.participants.find((p) => p.id === l.selfId);
          if (l.status === "connected" && me?.channelId)
            void window.voxy
              .command({
                type: "status",
                microphoneState: engine.microphoneState(),
                muted,
                deafened: l.deafened,
                sharing: me.sharing,
              })
              .catch((e) => setError(e.message));
        },
        (camera) => {
          const l = latest.current,
            me = l.room.participants.find((p) => p.id === l.selfId);
          if (l.status === "connected" && me?.channelId)
            void window.voxy
              .command({
                type: "status",
                microphoneState: engine.microphoneState(),
                muted: effectiveMuted.current,
                deafened: l.deafened,
                sharing: me.sharing,
                camera,
              })
              .catch((e) => setError(e.message));
        },
      ),
  );
  useEffect(() => {
    void Promise.all([window.voxy.profile(), window.voxy.releaseNotes()])
      .then(([p, notes]) => {
        engine.configurePreferences(p);
        setProfile(p);
        setNotes(notes);
      })
      .catch((e) => setError(e.message));
    const off = window.voxy.onEvent((event) => {
      if (event.type === "activity") setBackground(event.background);
      if (event.type === "open-direct") {
        setDirectTarget({ scope: event.scope, peer: event.peer });
        setPage("dm");
        clearNotice();
      }
      if (event.type === "connection") {
        if (event.status !== "connected") joinAbort.current?.abort();
        setReconnectMessage(
          event.status === "reconnecting"
            ? `Reconectando${event.attempt ? ` · tentativa ${event.attempt}/${event.maxAttempts}` : ""}… O canal de voz será restaurado quando possível.`
            : "",
        );
        if (event.message) setError(event.message);
        latest.current.status = event.status;
        setStatus(event.status);
        if (event.status === "connected") setPage("room");
        if (event.selfId) {
          latest.current.selfId = event.selfId;
          setSelfId(event.selfId);
        } else {
          if (event.status === "reconnecting" && !restoreVoice.current)
            restoreVoice.current =
              latest.current.room.participants.find(
                (p) => p.id === latest.current.selfId,
              )?.channelId ?? null;
          if (event.status !== "reconnecting") restoreVoice.current = null;
          engine.leave();
          setRoom(empty);
          latest.current.room = empty;
          setWatch(null);
          setWatchCamera(null);
          setWatching(new Set());
          setPage((current) => (current === "room" ? "home" : current));
        }
      }
      if (event.type === "room-games") {
        const next = {
          ...latest.current.room,
          socialGames: {
            ...latest.current.room.socialGames,
            [event.channelId]: event.games,
          },
        };
        latest.current.room = next;
        setRoom(next);
      }
      if (event.type === "room-pool") {
        const next = {
          ...latest.current.room,
          poolGames: {
            ...latest.current.room.poolGames,
            [event.channelId]: event.game,
          },
        };
        latest.current.room = next;
        setRoom(next);
      }
      if (event.type === "room-pose") {
        const p = latest.current.room.participants.find(
          (p) => p.id === event.id && p.channelId === event.channelId,
        );
        if (p) p.roomPose = event.pose ?? undefined;
      }
      if (event.type === "state") {
        engine.setSubscriptionSupport(
          !!event.state.features?.mediaSubscriptions,
        );
        latest.current.room = event.state;
        setRoom(event.state);
        if (
          pendingServer.current &&
          event.state.servers.some((s) => s.id === pendingServer.current)
        ) {
          setServerId(pendingServer.current);
          pendingServer.current = null;
        }
        if (!joining.current)
          engine.sync(event.state.participants, latest.current.selfId);
      }
      if (event.type === "signal") engine.signal(event.signal);
      if (event.type === "ptt") {
        engine.setPttPressed(event.pressed);
        if (event.error) setError(event.error);
      }
      if (event.type === "voice-shortcut") {
        if (event.error) setError(event.error);
        else if (
          latest.current.room.participants.some(
            (p) => p.id === latest.current.selfId && p.channelId,
          )
        ) {
          if (event.action === "mute") void toggleMute();
          else void toggleDeafen();
        }
      }
    });
    const changed = () => {
      void navigator.mediaDevices
        .enumerateDevices()
        .then(setDevices)
        .catch(() =>
          setError("Não foi possível listar os dispositivos de áudio."),
        );
    };
    navigator.mediaDevices.addEventListener("devicechange", changed);
    return () => {
      off();
      engine.leave();
      navigator.mediaDevices.removeEventListener("devicechange", changed);
    };
  }, [engine]);
  useEffect(() => {
    if (!room.servers.some((s) => s.id === serverId))
      setServerId(room.servers[0]?.id ?? "");
  }, [room.servers, serverId]);
  useEffect(() => {
    if (
      !room.channels.some((c) => c.id === channelId && c.serverId === serverId)
    )
      setChannelId(
        room.channels.find((c) => c.serverId === serverId && c.kind === "text")
          ?.id ??
          room.channels.find((c) => c.serverId === serverId)?.id ??
          "",
      );
  }, [room.channels, channelId, serverId]);
  const me = room.participants.find((p) => p.id === selfId),
    server = room.servers.find((s) => s.id === serverId),
    channel = room.channels.find((c) => c.id === channelId),
    voice = room.channels.find((c) => c.id === me?.channelId);
  const peers = room.participants.filter(
      (p) => p.channelId && p.channelId === me?.channelId,
    ),
    streams = peers.filter((p) => p.sharing);
  const remoteStreams = streams.filter((p) => p.id !== selfId);
  const streamKey = remoteStreams
    .map((p) => p.id)
    .sort()
    .join(",");
  // A finished share (or someone leaving the call) drops its watch state,
  // controls and focus.
  useEffect(() => {
    const live = new Set(streamKey ? streamKey.split(",") : []);
    setWatching((current) =>
      [...current].every((id) => live.has(id))
        ? current
        : new Set([...current].filter((id) => live.has(id))),
    );
    setWatch((current) =>
      current && current !== latest.current.selfId && !live.has(current)
        ? null
        : current,
    );
  }, [streamKey]);
  function watchScreen(id: string) {
    setWatchCamera(null);
    // The first chosen screen opens expanded; picking another one while
    // already watching shows them side by side instead of hiding the first.
    const others = [...watching].some((x) => x !== id);
    if (id !== selfId)
      setWatching((current) =>
        current.has(id) ? current : new Set([...current, id]),
      );
    setWatch(others ? null : id);
  }
  function stopWatching(id: string) {
    setWatching((current) => {
      if (!current.has(id)) return current;
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    setWatch((current) => (current === id ? null : current));
  }
  const galleryHasMedia = peers.some(
    (p) =>
      p.camera || (p.sharing && (p.id === selfId || watching.has(p.id))),
  );
  useEffect(() => {
    const eligible = !!voice?.roomPreset && !!room.features?.rooms3d;
    const entry = profile?.room3d?.entry ?? "ask";
    setRoomMode(eligible && entry === "always" && !profile?.lowResourceMode);
    setRoomPrompt(eligible && entry === "ask");
    setTvSource(null);
  }, [
    me?.channelId,
    voice?.roomPreset,
    room.features?.rooms3d,
    profile?.lowResourceMode,
  ]);
  const online = status === "connected";
  useEffect(() => {
    const view =
      !dialog && page === "room" && channel?.kind === "text"
        ? { scope: inbox.activeScope, channelId }
        : !dialog && page === "dm" && directTarget
          ? { scope: directTarget.scope, peer: directTarget.peer }
          : page === "friends"
            ? { scope: inbox.activeScope, friends: true }
            : {};
    void window.voxy.notificationView(view).catch((e) => setError(e.message));
  }, [
    page,
    channelId,
    channel?.kind,
    inbox.activeScope,
    directTarget?.scope,
    directTarget?.peer,
    dialog,
  ]);
  useEffect(() => {
    const target = notificationCenter.target;
    if (!target) return;
    if (target.peer) {
      openDirect({ scope: target.scope!, peer: target.peer });
      if (target.messageId)
        setLocatedMessage({
          scope: target.scope,
          peer: target.peer,
          id: target.messageId,
        });
      notificationCenter.setTarget(undefined);
      return;
    }
    if (target.scope !== inbox.activeScope) {
      const savedRoom = saved.rooms.find((r) => r.serverId === target.serverId);
      if (!savedRoom) {
        setError("Reconecte à sala desta notificação para abrir o destino.");
        notificationCenter.setTarget(undefined);
        return;
      }
      if (notificationConnecting.current === target.id) return;
      notificationConnecting.current = target.id;
      void reconnectSaved(savedRoom.id)
        .catch((e) => {
          setError(e.message);
          notificationCenter.setTarget(undefined);
        })
        .finally(() => {
          notificationConnecting.current = "";
        });
      return;
    }
    if (target.friends) setPage("friends");
    else if (target.channelId) {
      const targetChannel = room.channels.find(
        (c) => c.id === target.channelId,
      );
      if (!targetChannel)
        setError("Este canal foi removido ou não está disponível.");
      else {
        setPage("room");
        setServerId(targetChannel.serverId);
        setChannelId(target.channelId);
        if (target.messageId)
          setLocatedMessage({
            channelId: target.channelId,
            id: target.messageId,
          });
      }
    }
    notificationCenter.setTarget(undefined);
  }, [
    notificationCenter.target,
    inbox.activeScope,
    room.channels,
    saved.rooms,
  ]);
  useEffect(() => {
    const change = () => {
      const inactive = background || document.hidden;
      document.documentElement.dataset.background = String(inactive);
      engine.setBackground(inactive);
      if (
        (inactive && !pipActive) ||
        page !== "room" ||
        channelId !== me?.channelId
      )
        engine.setViewing([], []);
    };
    change();
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, [engine, page, channelId, me?.channelId, background, pipActive]);
  useEffect(() => {
    engine.setMetersVisible(dialog === "profile");
  }, [engine, dialog]);
  async function run(fn: () => Promise<unknown>, close = false) {
    setError("");
    setBusy(true);
    try {
      await fn();
      if (close) setDialog(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function command(c: Command) {
    return window.voxy.command(c);
  }
  async function open(d: Dialog, section = "Conta") {
    setError("");
    setName("");
    setDialog(d);
    if (d === "profile") setProfileSection(section);
    if (d === "host")
      await run(async () => {
        const list = await window.voxy.addresses();
        setAddresses(list);
        setAddress(list[0] ?? "127.0.0.1");
        setName("Nosso cantinho");
      });
    if (d === "share")
      await run(async () => {
        const list = await window.voxy.sources();
        setSources(list);
        setSource(list[0]?.id ?? "");
      });
    if (d === "camera") setCameraDevice(profile?.cameraDevice ?? "");
    if (d === "profile" || d === "camera")
      await run(async () =>
        setDevices(await navigator.mediaDevices.enumerateDevices()),
      );
  }
  async function joinVoice(c: Channel, retry = false) {
    setPage("room");
    if (joining.current) {
      setError(
        "Uma conexão de voz já está em andamento. Aguarde ou cancele a tentativa.",
      );
      return;
    }
    if (busy) {
      setError("Aguarde a operação atual e tente entrar na chamada novamente.");
      return;
    }
    if (latest.current.status !== "connected" || !selfId) {
      setError("Reconecte ao servidor antes de entrar na chamada.");
      return;
    }
    setChannelId(c.id);
    if (
      me?.channelId === c.id &&
      engine.isActive() &&
      media.callStage !== "failed" &&
      !retry
    )
      return;
    joining.current = true;
    const abort = new AbortController();
    joinAbort.current = abort;
    setBusy(true);
    setError("");
    setPendingVoice(c);
    setFailedVoice(null);
    const step = <T,>(task: Promise<T>, label: string, ms = 9000) =>
      deadline(task, ms, label, abort.signal);
    try {
      if (me?.channelId) {
        engine.leave();
        await step(
          command({ type: "voice", channelId: null }),
          "O servidor não confirmou a saída do canal anterior.",
        );
      }
      await step(
        engine.join(selfId, profile?.input ?? ""),
        "A preparação do áudio excedeu o tempo limite.",
        30000,
      );
      engine.stage("output");
      try {
        await step(
          engine.setOutput(profile?.output ?? ""),
          "A saída de áudio não respondeu em 5 segundos.",
          5000,
        );
      } catch (e) {
        if (abort.signal.aborted || !profile?.output) throw e;
        engine.trace("output.default-fallback");
        await step(
          engine.setOutput(""),
          "A saída padrão de áudio não respondeu.",
          5000,
        );
        setAudioNotice(
          "Saída salva indisponível; usando a saída padrão do Windows.",
        );
      }
      engine.stage("server");
      await step(
        command({ type: "voice", channelId: c.id }),
        "O servidor não confirmou a entrada no canal. Confira a conexão e a versão do host.",
      );
      await step(
        command({
          type: "status",
          microphoneState: engine.microphoneState(),
          muted: engine.isMuted(),
          deafened,
          sharing: false,
        }),
        "O servidor não confirmou o estado do áudio.",
      );
      if (
        latest.current.room.participants.find((p) => p.id === selfId)
          ?.channelId !== c.id
      )
        throw Error(
          "O servidor não confirmou sua presença no canal. Reconecte e confira a versão do host.",
        );
      engine.stage("connected");
    } catch (e) {
      engine.leave();
      if (!abort.signal.aborted) {
        engine.stage("failed");
        setFailedVoice(c);
        setError((e as Error).message);
      }
      if (
        latest.current.status === "connected" &&
        latest.current.selfId === selfId
      )
        await command({ type: "voice", channelId: null }).catch(() =>
          engine.trace("server.rollback-failed"),
        );
    } finally {
      joinAbort.current = null;
      joining.current = false;
      setPendingVoice(null);
      setBusy(false);
      engine.sync(latest.current.room.participants, selfId);
    }
  }
  useEffect(() => {
    if (
      status !== "connected" ||
      busy ||
      !restoreVoice.current ||
      joining.current ||
      !room.participants.some((p) => p.id === selfId)
    )
      return;
    const id = restoreVoice.current;
    restoreVoice.current = null;
    const previous = room.channels.find(
      (c) => c.id === id && c.kind === "voice",
    );
    if (previous) {
      setServerId(previous.serverId);
      void joinVoice(previous);
    } else
      setError(
        "Conexão restaurada. O canal anterior foi removido; escolha outro canal de voz.",
      );
  }, [status, selfId, room, busy]);
  useEffect(() => {
    const call = room.calls?.find((c) => c.accepted);
    if (!call || busy || joining.current || joinedCalls.current.has(call.id))
      return;
    const c = room.channels.find((c) => c.id === call.id);
    if (c) {
      joinedCalls.current.add(call.id);
      void joinVoice(c);
    }
  }, [room.calls, room.channels, busy]);
  async function leaveVoice() {
    joinAbort.current?.abort();
    restoreVoice.current = null;
    engine.leave();
    setWatch(null);
    setWatchCamera(null);
    setWatching(new Set());
    await command({ type: "voice", channelId: null });
  }
  async function toggleMute() {
    if (latest.current.deafened) return;
    const v = !latest.current.muted;
    latest.current.muted = v;
    setMuted(v);
    engine.setMuted(v);
    setAudioNotice(v ? "Microfone mutado" : "Microfone ativado");
  }
  async function toggleDeafen() {
    const v = !latest.current.deafened;
    latest.current.deafened = v;
    setDeafened(v);
    engine.setDeafened(v);
    setAudioNotice(
      v
        ? "Deafen ativo · microfone e áudio silenciados"
        : "Deafen desativado · estados restaurados",
    );
  }
  async function savePreferences(p: Profile) {
    const saved = await window.voxy.saveProfile(p);
    setProfile(saved);
    engine.configurePreferences(saved);
    await engine.setOutput(saved.output);
    await engine.setInput(saved.input, true);
  }
  function saveParticipantVolume(
    socketId: string,
    value: number,
    stream = false,
  ) {
    const person = latest.current.room.participants.find(
      (p) => p.id === socketId,
    );
    if (!person) return;
    const key = stream ? "streamVolumes" : "volumes";
    engine.volume(socketId, value, stream);
    setProfile((p) =>
      p ? { ...p, [key]: { ...p[key], [person.profile.id]: value } } : p,
    );
    void window.voxy
      .setVolume(person.profile.id, value, stream)
      .catch((e) => setError(e.message));
  }
  function submit(e: FormEvent, fn: () => Promise<unknown>) {
    e.preventDefault();
    void run(fn, true);
  }
  async function muteParticipant(socketId: string, value: boolean) {
    const person = latest.current.room.participants.find(
      (p) => p.id === socketId,
    );
    if (!person) return;
    await window.voxy.setParticipantMuted(person.profile.id, value);
    engine.muteParticipant(socketId, value, person.profile.id);
    setProfile((p) =>
      p
        ? {
            ...p,
            mutedParticipants: {
              ...p.mutedParticipants,
              [person.profile.id]: value,
            },
          }
        : p,
    );
  }
  const selectedParticipant =
    room.participants.find((p) => p.id === participantAudio?.id) ??
    (participantAudio && room.profiles?.[participantAudio.id]
      ? {
          id: participantAudio.id,
          profile: room.profiles[participantAudio.id],
          channelId: null,
          muted: false,
          deafened: false,
          sharing: false,
          host: false,
        }
      : undefined);
  function openUserProfile(id: string, x: number, y: number) {
    const person = room.participants.find((p) => p.profile.id === id);
    if (person || room.profiles?.[id])
      setParticipantAudio({ id: person?.id || id, x, y });
  }
  async function reconnectSaved(id: string) {
    const result = await window.voxy.reconnectRoom(id);
    setHostInfo(result.hostInfo);
    if (latest.current.room.servers.some((s) => s.id === result.serverId))
      setServerId(result.serverId);
    else pendingServer.current = result.serverId;
    setPage("room");
  }
  function openDirect(target: DirectTarget) {
    setDirectTarget(target);
    setPage("dm");
    clearNotice();
  }
  useEffect(() => {
    if (!notice) return;
    if (profile?.presence === "busy") {
      clearNotice();
      return;
    }
    const entry = inbox.rooms.find((r) => r.scope === notice.scope);
    if (
      entry &&
      profile &&
      !conversation(entry, notice.peer, profile.id).unread
    ) {
      clearNotice();
      return;
    }
    const timer = setTimeout(clearNotice, 10000);
    return () => clearTimeout(timer);
  }, [notice, inbox, profile?.id, profile?.presence]);
  const contextLabel =
    page === "home"
      ? "Início"
      : page === "dm"
        ? "Mensagens privadas"
        : page === "friends"
          ? "Amigos"
          : page === "news"
            ? "Novidades"
            : page === "notifications"
              ? "Notificações"
              : (server?.name ?? "Voxy");
  const callView =
    page === "room" &&
    channel?.kind === "voice" &&
    me?.channelId === channel.id;
  const voiceConnected =
    !!voice &&
    media.callStage !== "failed" &&
    (peers.length < 2 ||
      (media.diagnostics.length === peers.length - 1 &&
        media.diagnostics.every((d) => d.connection === "connected")));
  const rtts = media.diagnostics
    .map((d) => d.rtt)
    .filter((v): v is number => typeof v === "number");
  const latency = rtts.length
    ? Math.round(rtts.reduce((n, v) => n + v, 0) / rtts.length)
    : undefined;
  // Static avatar → animated GIF reference, for every profile we know.
  const avatarMotion = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of [
      ...Object.values(room.profiles ?? {}),
      ...room.participants.map((x) => x.profile),
    ])
      if (p?.avatarMotion && p.avatar) map[p.avatar] = p.avatarMotion;
    if (profile?.avatarMotion) map[profile.avatar] = profile.avatarMotion;
    return { map, enabled: !profile?.lowResourceMode };
  }, [
    room.profiles,
    room.participants,
    profile?.avatar,
    profile?.avatarMotion,
    profile?.lowResourceMode,
  ]);
  if (!profile)
    return (
      <>
        <header className="window-titlebar">Voxy</header>
        <main className="boot">Abrindo Voxy…{error && <p>{error}</p>}</main>
      </>
    );
  return (
    <AvatarImages.Provider value={room.avatars ?? {}}>
     <AvatarMotion.Provider value={avatarMotion}>
      <TooltipLayer />
      <header className="window-titlebar">
        <img
          className="titlebar-icon"
          src="./assets/brand/voxy.svg"
          alt=""
          aria-hidden="true"
        />
        <span className="titlebar-wordmark">Voxy</span>
        <span className="titlebar-version">{appVersion}</span>
        <span className="titlebar-context">{contextLabel}</span>
        {deafened && <span className="titlebar-call-state">Deafen ativo</span>}
      </header>
      {audioNotice && (
        <div className="audio-notice" role="status">
          {audioNotice}
        </div>
      )}
      <div className="app-shell">
        {notes && (
          <Modal
            title={"Novidades · Voxy " + notes.version}
            close={() =>
              void run(async () => {
                await window.voxy.markReleaseNotes(notes.version);
                setNotes(null);
              })
            }
          >
            <h3>{notes.title}</h3>
            <ul className="release-list">
              {notes.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await window.voxy.markReleaseNotes(notes.version);
                  setNotes(null);
                })
              }
            >
              Entendi, vamos lá
            </button>
            {error && (
              <p role="alert" className="modal-error">
                {error}
              </p>
            )}
          </Modal>
        )}
        <ServerRail
          room={room}
          page={page}
          serverId={serverId}
          saved={saved}
          busy={busy}
          online={online}
          canCreate={!!me?.host}
          unread={unreadTotal(inbox, profile.id)}
          notifications={
            notificationCenter.state.items.filter((n) => !n.read).length
          }
          unreadServers={Object.fromEntries(
            Object.entries(notificationCenter.state.unreadServers).map(
              ([key, count]) => [key.split(":").at(-1)!, count],
            ),
          )}
          navigate={setPage}
          select={(id) => {
            setServerId(id);
            setPage("room");
            void window.voxy.visitServer(id).catch((e) => setError(e.message));
          }}
          reconnect={(id) => void run(() => reconnectSaved(id))}
          create={() => void open(online ? "server" : "host")}
          join={() => void open("join")}
        />
        <aside className="channel-panel">
          <header className="server-header">
            {profile.theme === "kuromi" && <KuromiMark />}
            {page !== "dm" && server?.icon && (
              <Avatar avatar={server.icon} className="server-header-photo" />
            )}
            <div className="server-header-copy">
              <h2>
                {page === "dm"
                  ? "Mensagens privadas"
                  : (server?.name ?? "Seu espaço")}
              </h2>
              <small className={"server-header-status " + status}>
                {page === "dm" ? (
                  "Só entre vocês"
                ) : online ? (
                  <>
                    <i className="status-dot" /> Conectado ·{" "}
                    {room.participants.length}/{MAX_PARTICIPANTS} online
                  </>
                ) : status === "reconnecting" ? (
                  "Reconectando…"
                ) : (
                  "Sua sala privada"
                )}
              </small>
            </div>
            {server && page !== "dm" && (
              <button
                className="icon-button"
                title="Gerenciar servidor e canais"
                onClick={() => void open("manage")}
              >
                <Settings size={17} />
              </button>
            )}
          </header>
          <div className="channel-scroll">
            {online && page !== "dm" && (
              <label className="channel-filter">
                <Search size={16} />
                <input
                  aria-label="Filtrar canais"
                  placeholder="Encontrar um canal"
                  value={channelQuery}
                  onChange={(e) => setChannelQuery(e.target.value)}
                />
              </label>
            )}
            {page === "dm" ? (
              <DirectList
                profiles={room.profiles}
                onProfile={openUserProfile}
                legacyHost={online && !room.features?.directMessages}
                inbox={inbox}
                participants={room.participants}
                owner={profile.id}
                selected={directTarget}
                open={openDirect}
              />
            ) : online ? (
              <>
                {(["text", "voice"] as const).map((type) => (
                  <section className="channel-group" key={type}>
                    <div className="category">
                      <span>
                        {type === "text" ? "Canais de texto" : "Canais de voz"}
                      </span>
                      {me?.host && (
                        <button
                          title={
                            "Criar canal de " +
                            (type === "voice" ? "voz" : "texto")
                          }
                          onClick={() => {
                            setKind(type);
                            void open("channel");
                          }}
                        >
                          <Plus size={16} />
                        </button>
                      )}
                    </div>
                    {room.channels
                      .filter(
                        (c) =>
                          c.serverId === serverId &&
                          c.kind === type &&
                          c.name
                            .toLocaleLowerCase()
                            .includes(channelQuery.toLocaleLowerCase()),
                      )
                      .map((c) => (
                        <div key={c.id}>
                          <button
                            className={
                              "channel " +
                              (page === "room" && c.id === channelId
                                ? "active"
                                : "") +
                              (c.id === me?.channelId
                                ? " connected-channel"
                                : "")
                            }
                            aria-current={
                              page === "room" && c.id === channelId
                                ? "page"
                                : undefined
                            }
                            onClick={() => {
                              setPage("room");
                              c.kind === "voice"
                                ? void joinVoice(c)
                                : setChannelId(c.id);
                            }}
                          >
                            {type === "text" ? (
                              <Hash size={18} />
                            ) : (
                              <Volume2 size={18} />
                            )}
                            <span>{c.name}</span>
                            {type === "voice" &&
                              room.participants.some(
                                (p) => p.channelId === c.id,
                              ) && (
                                <span
                                  className="channel-count"
                                  aria-hidden="true"
                                >
                                  {
                                    room.participants.filter(
                                      (p) => p.channelId === c.id,
                                    ).length
                                  }
                                </span>
                              )}
                            {!!notificationCenter.state.unreadChannels[
                              inbox.activeScope + ":" + c.id
                            ] && (
                              <span
                                className="unread-badge"
                                aria-label="Mensagens não lidas"
                              >
                                {
                                  notificationCenter.state.unreadChannels[
                                    inbox.activeScope + ":" + c.id
                                  ]
                                }
                              </span>
                            )}
                          </button>
                          {type === "voice" &&
                            room.participants
                              .filter((p) => p.channelId === c.id)
                              .map((p) => (
                                <div
                                  className={
                                    "channel-person " +
                                    (media.speaking.has(p.id)
                                      ? "is-speaking"
                                      : "")
                                  }
                                  key={p.id}
                                  onContextMenu={(e) => {
                                    if (p.id !== selfId) {
                                      e.preventDefault();
                                      setParticipantAudio({
                                        id: p.id,
                                        x: e.clientX,
                                        y: e.clientY,
                                      });
                                    }
                                  }}
                                >
                                  <Avatar
                                    avatar={p.profile.avatar}
                                    className={
                                      "mini-avatar " +
                                      (media.speaking.has(p.id)
                                        ? "speaking"
                                        : "")
                                    }
                                  />
                                  <span
                                    style={{
                                      color: nicknameColor(
                                        room,
                                        serverId,
                                        p.profile,
                                      ),
                                    }}
                                  >
                                    {p.profile.name}
                                  </span>
                                  <Presence value={p.profile.presence} />
                                  {p.sharing && (
                                    <span className="live-label sidebar-live">
                                      AO VIVO
                                    </span>
                                  )}
                                  {p.camera && (
                                    <span title="Câmera ligada">
                                      <Video size={13} />
                                    </span>
                                  )}
                                  <ParticipantStatus
                                    muted={p.muted}
                                    microphoneState={p.microphoneState}
                                    speaking={media.speaking.has(p.id)}
                                    deafened={p.deafened}
                                    locallyMuted={
                                      !!profile.mutedParticipants?.[
                                        p.profile.id
                                      ]
                                    }
                                  />
                                </div>
                              ))}
                        </div>
                      ))}
                  </section>
                ))}
              </>
            ) : (
              <div className="sidebar-empty">
                <Radio size={32} />
                <h3>Perto, mesmo de longe.</h3>
                <p>Hospede uma sala e traga seus amigos pela rede privada.</p>
                <button className="primary" onClick={() => void open("host")}>
                  Hospedar sala
                </button>
                <button onClick={() => void open("join")}>
                  Entrar com convite
                </button>
              </div>
            )}
          </div>
          {voice && (
            <div
              className={
                "voice-status " +
                (media.callStage === "failed"
                  ? "failed"
                  : voiceConnected
                    ? "connected"
                    : "pending")
              }
            >
              <div className="voice-status-copy">
                <strong>
                  <SignalHigh size={15} aria-hidden="true" />
                  {media.callStage === "failed"
                    ? "Falha na conexão de áudio"
                    : peers.length < 2
                      ? "No canal de voz"
                      : voiceConnected
                        ? "Voz conectada"
                        : "Conectando áudio…"}
                </strong>
                <small>
                  {voice.name}
                  {room.servers.find((s) => s.id === voice.serverId)
                    ? " · " +
                      room.servers.find((s) => s.id === voice.serverId)!.name
                    : ""}
                  {latency !== undefined ? " · " + latency + " ms" : ""}
                </small>
                {profile.pttEnabled && (
                  <small className={media.micOpen ? "ptt-open" : ""}>
                    {media.micOpen
                      ? "Falando"
                      : "Segure " +
                        PTT_KEYS[profile.pttKey ?? "KeyV"].label +
                        " para falar"}{" "}
                    · PTT
                  </small>
                )}
              </div>
              <button
                className="icon-button"
                title="Ver diagnóstico da chamada"
                onClick={() => void open("diagnostics")}
              >
                <Activity size={17} />
              </button>
              <button
                className="icon-button"
                title="Sair do canal de voz"
                onClick={() => void run(leaveVoice)}
              >
                <PhoneOff size={17} />
              </button>
            </div>
          )}
          <footer className={"profile-bar " + (callView ? "in-call" : "")}>
            <button
              className="profile-identity"
              onClick={() => void open("profile")}
              title="Editar perfil"
            >
              <span
                className={
                  "avatar-with-presence " +
                  (media.speaking.has(selfId) ? "is-speaking" : "")
                }
              >
                <Avatar avatar={profile.avatar} />
                <Presence value={online ? profile.presence : "offline"} />
              </span>
              <span>
                <strong
                  style={{ color: nicknameColor(room, serverId, profile) }}
                >
                  {profile.name}
                </strong>
                <small>
                  {online
                    ? presenceLabels[profile.presence ?? "online"] +
                      " · Conectado"
                    : status === "reconnecting"
                      ? "Reconectando…"
                      : "Desconectado"}
                </small>
              </span>
            </button>
            <>
                <button
                  className={
                    "icon-button profile-audio " +
                    (muted || deafened ? "danger-text" : "")
                  }
                  disabled={deafened}
                  aria-pressed={muted || deafened}
                  title={muted ? "Ativar microfone" : "Mutar microfone"}
                  aria-label={muted ? "Ativar microfone" : "Mutar microfone"}
                  onClick={() => void run(toggleMute)}
                >
                  <ParticipantStatus
                    muted={muted || deafened}
                    deafened={false}
                    showMicrophone
                    microphoneState={engine.microphoneState()}
                    speaking={media.speaking.has(selfId)}
                  />
                </button>
                <button
                  className={
                    "icon-button profile-audio " +
                    (deafened ? "danger-text" : "")
                  }
                  title={deafened ? "Desativar Deafen" : "Silenciar áudio"}
                  aria-label={
                    deafened ? "Desativar Deafen" : "Silenciar áudio"
                  }
                  aria-pressed={deafened}
                  onClick={() => void run(toggleDeafen)}
                >
                  {deafened ? (
                    <HeadphoneOff size={18} />
                  ) : (
                    <Headphones size={18} />
                  )}
                </button>
            </>
            <button
              className="icon-button"
              title="Configurações"
              onClick={() => void open("profile")}
            >
              <Settings size={18} />
            </button>
          </footer>
        </aside>
        <main className="workspace">
          <RemoteUpdate compact />
          <header className="workspace-header">
            <div>
              {page === "notifications" ? (
                <Bell />
              ) : page === "dm" ? (
                <MessageCircle />
              ) : page === "news" ? (
                <Megaphone />
              ) : page === "home" ? (
                <AudioLines />
              ) : page === "friends" ? (
                <Users />
              ) : channel?.kind === "voice" ? (
                <Volume2 />
              ) : (
                <Hash />
              )}
              <strong>
                {page === "notifications"
                  ? "Notificações"
                  : page === "friends"
                    ? "Amigos"
                    : page === "dm"
                      ? (findConversation(inbox, directTarget).contact?.name ??
                        "Mensagens privadas")
                      : page === "news"
                        ? "Novidades do Voxy"
                        : page === "home"
                          ? "Início"
                          : (channel?.name ?? "Bem-vindo ao Voxy")}
              </strong>
              <span className="header-description">
                {page === "dm"
                  ? "Conversa privada"
                  : page === "news"
                    ? "Versões e novidades"
                    : page === "home"
                      ? "Seu ponto de encontro"
                      : page === "friends"
                        ? "Pedidos, amigos e conversas"
                        : page === "notifications"
                          ? "Menções, mensagens e avisos"
                          : channel?.kind === "voice"
                            ? (() => {
                                const n = room.participants.filter(
                                  (p) => p.channelId === channel.id,
                                ).length;
                                return n === 1
                                  ? "1 participante"
                                  : n + " participantes";
                              })()
                            : "Um lugar só para vocês."}
              </span>
            </div>
            <div className="workspace-actions">
              {callView && (
                <span
                  className={
                    "quality-pill " +
                    (media.callStage === "failed"
                      ? "failed"
                      : voiceConnected
                        ? "connected"
                        : "pending")
                  }
                  role="status"
                >
                  <SignalHigh size={14} aria-hidden="true" />
                  {media.callStage === "failed"
                    ? "Sem conexão"
                    : voiceConnected
                      ? "Conectado" +
                        (latency !== undefined ? " · " + latency + " ms" : "")
                      : "Conectando…"}
                </span>
              )}
              {page === "room" && online && channel?.kind === "text" && (
                <button
                  className="icon-button"
                  title={
                    membersOpen ? "Ocultar participantes" : "Mostrar participantes"
                  }
                  aria-pressed={membersOpen}
                  onClick={() => setMembersOpen(!membersOpen)}
                >
                  {membersOpen ? (
                    <PanelRightClose size={18} />
                  ) : (
                    <PanelRightOpen size={18} />
                  )}
                </button>
              )}
              <button
                className="icon-button"
                title="Diagnóstico de conexão"
                onClick={() => void open("diagnostics")}
              >
                <Network size={18} />
              </button>
              {online && (
                <button
                  className="icon-button"
                  title="Desconectar da sala"
                  onClick={() =>
                    void run(async () => {
                      engine.leave();
                      await window.voxy.disconnect();
                      setHostInfo(undefined);
                    })
                  }
                >
                  <LogOut size={18} />
                </button>
              )}
            </div>
          </header>
          {notificationCenter.alert && (
            <div className="direct-notice" role="status">
              <MessageCircle size={18} />
              <span>
                <strong>{notificationCenter.alert.title}</strong>
                {notificationCenter.alert.kind.startsWith("friend-") && (
                  <small>{notificationCenter.alert.body}</small>
                )}
              </span>
              <button
                onClick={() => {
                  void window.voxy
                    .openNotification(notificationCenter.alert!.id)
                    .catch((e) => setError(e.message));
                  notificationCenter.setAlert(undefined);
                }}
              >
                {notificationCenter.alert.kind.startsWith("friend-")
                  ? "Ver amigos"
                  : "Abrir conversa"}
              </button>
              <button
                title="Fechar notificação"
                onClick={() => notificationCenter.setAlert(undefined)}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {reconnectMessage && (
            <div className="reconnect-banner" role="status">
              {reconnectMessage}
            </div>
          )}
          {pendingVoice && (
            <div className="error-banner" role="status" aria-live="polite">
              <span>{callStageLabels[media.callStage ?? "microphone"]}</span>
              <button
                onClick={() => {
                  joinAbort.current?.abort();
                  engine.leave();
                }}
              >
                Cancelar conexão
              </button>
            </div>
          )}
          {(error || media.error) && (
            <div className="error-banner" role="alert">
              <span>{error || media.error}</span>
              {(failedVoice || voice) && !pendingVoice && (
                <button
                  disabled={busy || !online}
                  onClick={() => void joinVoice(failedVoice ?? voice!, true)}
                >
                  Tentar novamente
                </button>
              )}
              <button onClick={() => void open("diagnostics")}>
                Ver diagnóstico
              </button>
              {media.error.includes("Retomar") && (
                <button onClick={() => engine.resumeAudio()}>
                  Retomar áudio
                </button>
              )}
              <button
                onClick={() => {
                  setError("");
                  engine.resumeAudio();
                }}
              >
                Fechar aviso
              </button>
            </div>
          )}
          {(room.calls || []).map((call) => (
            <div className="direct-call-banner" key={call.id} role="status">
              <span>
                {call.accepted
                  ? "Chamada privada"
                  : call.caller === profile.id
                    ? "Chamando"
                    : "Chamada de"}{" "}
                {room.profiles?.[
                  call.caller === profile.id ? call.recipient : call.caller
                ]?.name || "amigo"}
              </span>
              {!call.accepted && call.recipient === profile.id && (
                <>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        command({
                          type: "call.respond",
                          id: call.id,
                          accept: true,
                        }),
                      )
                    }
                  >
                    Aceitar chamada
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      void run(() =>
                        command({
                          type: "call.respond",
                          id: call.id,
                          accept: false,
                        }),
                      )
                    }
                  >
                    Recusar chamada
                  </button>
                </>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  void run(() => command({ type: "call.end", id: call.id }))
                }
              >
                {call.accepted ? "Encerrar chamada" : "Cancelar chamada"}
              </button>
            </div>
          ))}
          {page === "notifications" ? (
            <NotificationCenter state={notificationCenter.state} />
          ) : page === "friends" ? (
            <Friends
              room={room}
              inbox={inbox}
              profile={profile}
              online={online}
              command={command}
              open={openDirect}
              inspect={openUserProfile}
            />
          ) : page === "dm" ? (
            <>
              <DirectConversation
                locateMessage={
                  locatedMessage?.peer === directTarget?.peer &&
                  locatedMessage?.scope === directTarget?.scope
                    ? locatedMessage
                    : undefined
                }
                profiles={room.profiles}
                onProfile={openUserProfile}
                inbox={inbox}
                target={directTarget}
                owner={profile.id}
                online={online}
                supported={!!room.features?.directMessages}
                participants={room.participants}
                command={command}
              />
              {inboxError && (
                <p className="chat-error" role="alert">
                  {inboxError}
                </p>
              )}
            </>
          ) : page === "news" ? (
            <ReleaseChannel />
          ) : page === "home" || !online ? (
            <Home
              name={profile.name}
              theme={profile.theme}
              saved={saved}
              busy={busy}
              host={() => void open("host")}
              join={() => void open("join")}
              create={() => void open(online ? "server" : "host")}
              canCreate={!online || !!me?.host}
              reconnect={(id) => void run(() => reconnectSaved(id))}
              room={room}
              online={online}
              selfId={selfId}
              serverId={serverId}
              speaking={media.speaking}
              muted={muted}
              deafened={deafened}
              onMute={() => void run(toggleMute)}
              onDeafen={() => void run(toggleDeafen)}
              openCall={() => {
                if (!voice) return;
                setServerId(voice.serverId);
                setChannelId(voice.id);
                setPage("room");
              }}
              openChannel={(server, id) => {
                setServerId(server);
                setChannelId(id);
                setPage("room");
              }}
              selectServer={(id) => {
                setServerId(id);
                setPage("room");
                void window.voxy
                  .visitServer(id)
                  .catch((e) => setError(e.message));
              }}
              credit={() =>
                void window.voxy
                  .openExternal("https://devbarros.com/")
                  .catch((e) => setError(e.message))
              }
            />
          ) : channel?.kind === "text" ? (
            <div className="chat-layout">
            <div className="chat-column">
            <Chat
              locateMessage={
                locatedMessage?.channelId === channelId
                  ? locatedMessage
                  : undefined
              }
              profiles={room.profiles}
              nameColor={(id) =>
                nicknameColor(room, serverId, room.profiles?.[id] || { id })
              }
              onProfile={(id, x, y) => {
                const p = room.participants.find((p) => p.profile.id === id);
                if (p || room.profiles?.[id])
                  setParticipantAudio({ id: p?.id || id, x, y });
              }}
              key={channelId}
              channelId={channelId}
              name={channel.name}
              messages={room.messages.filter((m) => m.channelId === channelId)}
              busy={busy}
              authorId={profile.id}
              onEdit={(id, text) => command({ type: "message.edit", id, text })}
              onDelete={(id) => command({ type: "message.delete", id })}
              onReact={(id, emoji) =>
                command({ type: "message.react", id, emoji })
              }
              onSend={(text, image, replyTo) =>
                command({ type: "message", channelId, text, image, replyTo })
              }
            />
            </div>
            {membersOpen && (
              <MembersPanel
                room={room}
                serverId={serverId}
                selfId={selfId}
                speaking={media.speaking}
                onMenu={(id, x, y) => setParticipantAudio({ id, x, y })}
                onOpen={(p) =>
                  p.id === selfId
                    ? void open("profile")
                    : inbox.activeScope &&
                      openDirect({
                        scope: inbox.activeScope,
                        peer: p.profile.id,
                      })
                }
              />
            )}
            </div>
          ) : channel?.kind === "voice" ? (
            <div className="chat-layout call-layout">
            <section
              className={
                "call-view " +
                (me?.channelId === channelId ? "joined " : "") +
                (roomMode && me?.channelId === channelId ? "room-active" : "")
              }
            >
              {me?.channelId === channelId &&
                channel.roomPreset &&
                room.features?.rooms3d && (
                  <div className="room-mode-switch">
                    <button
                      aria-pressed={!roomMode}
                      onClick={() => {
                        setRoomMode(false);
                        setRoomPrompt(false);
                      }}
                    >
                      Visualização tradicional
                    </button>
                    <button
                      aria-pressed={roomMode}
                      onClick={() => {
                        setRoomMode(true);
                        setRoomPrompt(false);
                      }}
                    >
                      Entrar na sala 3D
                    </button>
                    <button onClick={() => void open("profile", "Salas 3D")}>
                      Personagem e opções 3D
                    </button>
                  </div>
                )}
              {roomPrompt && me?.channelId === channelId && (
                <p className="room-invitation">
                  Este canal tem um ambiente 3D pronto. Entre na sala ou
                  continue na chamada tradicional.
                </p>
              )}
              {roomMode &&
                me?.channelId === channelId &&
                channel.roomPreset && (
                  <RoomBoundary
                    fallback={() => {
                      setRoomMode(false);
                      setError("A sala 3D não carregou. A chamada continua.");
                    }}
                  >
                    <Suspense
                      fallback={
                        <div className="room-module-loading" role="status">
                          <PersonStanding size={36} />
                          <strong>Preparando seu espaço…</strong>
                          <span>A chamada continua conectada.</span>
                        </div>
                      }
                    >
                      <RoomView
                        key={channel.id + channel.roomPreset}
                        preset={channel.roomPreset}
                        selfId={selfId}
                        people={peers}
                        profile={profile}
                        media={media}
                        engine={engine}
                        command={command}
                        paused={background || !!dialog}
                        fallback={(message) => {
                          setRoomMode(false);
                          setError(message);
                        }}
                        focus={watchScreen}
                        onSource={setTvSource}
                        sourceId={room.televisions?.[channel.id]}
                        pool={room.poolGames?.[channel.id]}
                        games={room.socialGames?.[channel.id]}
                        muted={muted}
                        deafened={deafened}
                        onMute={() => void run(toggleMute)}
                        onDeafen={() => void run(toggleDeafen)}
                        onSettings={() => void open("profile", "Salas 3D")}
                        onCustomize={() => void open("avatar")}
                        onTraditional={() => {
                          setRoomMode(false);
                          setRoomPrompt(false);
                        }}
                        onLeave={() => void run(leaveVoice)}
                        onShare={() =>
                          media.sharing
                            ? void run(() => engine.stopShare())
                            : void open("share")
                        }
                        onCamera={() =>
                          media.cameraActive
                            ? void run(() => engine.stopCamera())
                            : void open("camera")
                        }
                        onVolume={(id, value) =>
                          saveParticipantVolume(id, value, true)
                        }
                        onParticipant={openUserProfile}
                      />
                    </Suspense>
                  </RoomBoundary>
                )}
              <div
                className={
                  "call-stage " +
                  (me?.channelId === channelId && galleryHasMedia
                    ? "has-media"
                    : "")
                }
              >
                {me?.channelId === channelId && remoteStreams.length > 1 && (
                  <div
                    className="stream-picker"
                    role="group"
                    aria-label="Escolha qual transmissão assistir"
                  >
                    <span className="stream-picker-label">
                      <Radio size={14} aria-hidden="true" />
                      {remoteStreams.length} transmissões
                    </span>
                    {remoteStreams.map((p) => (
                      <button
                        key={p.id}
                        className={watching.has(p.id) ? "active" : ""}
                        aria-pressed={watching.has(p.id)}
                        title={
                          watching.has(p.id)
                            ? "Parar de assistir"
                            : "Assistir à transmissão"
                        }
                        onClick={() =>
                          watching.has(p.id)
                            ? stopWatching(p.id)
                            : watchScreen(p.id)
                        }
                      >
                        <Avatar avatar={p.profile.avatar} />
                        <span className="stream-picker-name">
                          {p.profile.name}
                        </span>
                        <span className="stream-picker-state">
                          {watching.has(p.id) ? "Assistindo" : "Assistir"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {me?.channelId === channelId && (
                  <MediaGallery
                    television={roomMode ? tvSource : undefined}
                    onPictureInPicture={setPipActive}
                    background={background}
                    participants={peers}
                    watching={watching}
                    onStopWatching={stopWatching}
                    selfId={selfId}
                    media={media}
                    profile={profile}
                    deafened={deafened}
                    focus={
                      watchCamera
                        ? "camera:" + watchCamera
                        : watch
                          ? "screen:" + watch
                          : null
                    }
                    onFocus={(key) => {
                      if (key?.startsWith("screen:")) {
                        watchScreen(key.slice(7));
                        return;
                      }
                      setWatch(null);
                      setWatchCamera(
                        key?.startsWith("camera:") ? key.slice(7) : null,
                      );
                    }}
                    onViewing={(screens, cameras) =>
                      engine.setViewing(screens, cameras)
                    }
                    onVolume={(id, value) =>
                      saveParticipantVolume(id, value, true)
                    }
                  />
                )}
                <div
                  className={
                    "participant-grid " +
                    (roomMode && me?.channelId === channelId
                      ? "room-participants"
                      : "")
                  }
                  data-count={
                    room.participants.filter((p) => p.channelId === channelId)
                      .length
                  }
                >
                  {room.participants
                    .filter((p) => p.channelId === channelId)
                    .map((p) => (
                      <article
                        onContextMenu={(e) => {
                          if (p.id !== selfId) {
                            e.preventDefault();
                            setParticipantAudio({
                              id: p.id,
                              x: e.clientX,
                              y: e.clientY,
                            });
                          }
                        }}
                        key={p.id}
                        data-participant={p.id}
                        className={
                          "participant-card " +
                          (media.speaking.has(p.id) ? "talking " : "") +
                          (p.sharing ? "is-sharing " : "") +
                          (watching.has(p.id) ? "is-watched " : "") +
                          (p.id === selfId ? "self" : "")
                        }
                      >
                        <div className="tile-top">
                          <div className="tile-badges">
                            {p.sharing && (
                              <span className="live-label">Ao vivo</span>
                            )}
                            {p.camera && (
                              <span className="tile-badge">
                                <Video size={12} aria-hidden="true" /> Câmera
                              </span>
                            )}
                            <RoleBadges
                              roles={memberRoles(room, serverId, p.profile.id)}
                            />
                          </div>
                          {p.id !== selfId && p.channelId === me?.channelId && (
                            <button
                              className="participant-options"
                              aria-label={"Opções de " + p.profile.name}
                              title={"Opções de " + p.profile.name}
                              onClick={(e) => {
                                const r =
                                  e.currentTarget.getBoundingClientRect();
                                setParticipantAudio({
                                  id: p.id,
                                  x: r.right,
                                  y: r.bottom,
                                });
                              }}
                            >
                              <MoreHorizontal size={17} />
                            </button>
                          )}
                        </div>
                        <div className="tile-center">
                          <Avatar
                            className="large-avatar"
                            avatar={p.profile.avatar}
                          />
                        </div>
                        <div className="tile-foot">
                          <div className="participant-name">
                            <span
                              style={{
                                color: nicknameColor(room, serverId, p.profile),
                              }}
                            >
                              {p.profile.name}
                              {p.id === selfId ? " (você)" : ""}
                            </span>
                            <Presence value={p.profile.presence} />
                            <ParticipantStatus
                              muted={p.muted}
                              microphoneState={p.microphoneState}
                              speaking={media.speaking.has(p.id)}
                              deafened={p.deafened}
                              locallyMuted={
                                !!profile.mutedParticipants?.[p.profile.id]
                              }
                            />
                          </div>
                          {p.sharing &&
                            p.id !== selfId &&
                            me?.channelId === channelId &&
                            (watching.has(p.id) ? (
                              <button
                                className="watch-button watching"
                                aria-pressed="true"
                                aria-label={
                                  "Parar de assistir à tela de " +
                                  p.profile.name
                                }
                                title="Parar de assistir"
                                onClick={() => stopWatching(p.id)}
                              >
                                <MonitorOff size={14} aria-hidden="true" />
                                <span>Parar</span>
                              </button>
                            ) : (
                              <button
                                className="watch-button"
                                aria-pressed="false"
                                aria-label={
                                  "Assistir à tela de " + p.profile.name
                                }
                                title="Assistir à transmissão"
                                onClick={() => watchScreen(p.id)}
                              >
                                <MonitorPlay size={14} aria-hidden="true" />
                                <span>Assistir</span>
                              </button>
                            ))}
                        </div>
                      </article>
                    ))}
                  {!room.participants.some((p) => p.channelId === channelId) && (
                    <div className="call-empty">
                      <span className="empty-badge">
                        <Headphones size={26} />
                      </span>
                      <h2>Ninguém na sala ainda</h2>
                      <p>Entre para falar, mostrar sua tela ou ligar a câmera.</p>
                    </div>
                  )}
                </div>
              </div>
              {me?.channelId === channelId ? (
                <CallDock
                  busy={busy}
                  muted={muted}
                  deafened={deafened}
                  microphoneState={engine.microphoneState()}
                  speaking={media.speaking.has(selfId)}
                  cameraActive={!!media.cameraActive}
                  sharing={media.sharing}
                  quality={quality}
                  onMute={() => void run(toggleMute)}
                  onDeafen={() => void run(toggleDeafen)}
                  onCamera={() =>
                    media.cameraActive
                      ? void run(() => engine.stopCamera())
                      : void open("camera")
                  }
                  onSwitchCamera={() => void open("camera")}
                  onShare={() =>
                    media.sharing
                      ? void run(() => engine.stopShare())
                      : void open("share")
                  }
                  onQuality={(q) => {
                    setQuality(q);
                    void run(() => engine.setQuality(q));
                  }}
                  onSettings={() => void open("profile", "Áudio e Voz")}
                  onLeave={() => void run(leaveVoice)}
                />
              ) : (
                <div className="call-join">
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => void joinVoice(channel)}
                  >
                    <Headphones size={18} />
                    {busy ? "Conectando…" : "Entrar na conversa"}
                  </button>
                </div>
              )}
            </section>
            </div>
          ) : (
            <div className="welcome">
              <h1>Seu servidor está pronto.</h1>
              <p>Crie um canal para começar.</p>
              {me?.host && (
                <button
                  className="primary"
                  onClick={() => void open("channel")}
                >
                  Criar canal
                </button>
              )}
            </div>
          )}
          {online && hostInfo && (
            <div className="invite-strip">
              <Radio size={14} />
              <span>
                Você está hospedando em {hostInfo.address}:{hostInfo.port}
              </span>
              <button
                onClick={() =>
                  void run(() => window.voxy.copy(hostInfo.invite))
                }
              >
                <Copy size={14} /> Copiar convite
              </button>
            </div>
          )}
        </main>
        {selectedParticipant && participantAudio && (
          <ParticipantMenu
            x={participantAudio.x}
            y={participantAudio.y}
            name={selectedParticipant.profile.name}
            offline={
              !room.participants.some(
                (p) => p.profile.id === selectedParticipant.profile.id,
              )
            }
            addFriend={
              selectedParticipant.profile.id !== profile.id &&
              !(room.friendships || []).some((f) =>
                [f.requester, f.recipient].includes(
                  selectedParticipant.profile.id,
                ),
              )
                ? () =>
                    void run(() =>
                      command({
                        type: "friend.request",
                        memberId: selectedParticipant.profile.id,
                      }),
                    )
                : undefined
            }
            call={
              (room.friendships || []).some(
                (f) =>
                  f.status === "accepted" &&
                  [f.requester, f.recipient].includes(
                    selectedParticipant.profile.id,
                  ),
              ) &&
              room.participants.some(
                (p) => p.profile.id === selectedParticipant.profile.id,
              )
                ? () => {
                    setParticipantAudio(null);
                    void run(() =>
                      command({
                        type: "call.invite",
                        memberId: selectedParticipant.profile.id,
                      }),
                    );
                  }
                : undefined
            }
            profile={selectedParticipant.profile}
            roles={memberRoles(room, serverId, selectedParticipant.profile.id)}
            color={
              page === "room"
                ? nicknameColor(room, serverId, selectedParticipant.profile)
                : selectedParticipant.profile.nicknameColor || undefined
            }
            audioAvailable={
              selectedParticipant.id !== selfId &&
              !!me?.channelId &&
              selectedParticipant.channelId === me.channelId
            }
            muted={
              !!profile.mutedParticipants?.[selectedParticipant.profile.id]
            }
            volume={profile.volumes?.[selectedParticipant.profile.id] ?? 1}
            close={() => setParticipantAudio(null)}
            toggleMute={() =>
              void run(() =>
                muteParticipant(
                  selectedParticipant.id,
                  !profile.mutedParticipants?.[selectedParticipant.profile.id],
                ),
              )
            }
            changeVolume={(value) =>
              saveParticipantVolume(selectedParticipant.id, value)
            }
            direct={
              inbox.activeScope && selectedParticipant.id !== selfId
                ? () => {
                    openDirect({
                      scope: inbox.activeScope!,
                      peer: selectedParticipant.profile.id,
                    });
                    setParticipantAudio(null);
                  }
                : undefined
            }
          />
        )}
        {dialog && (
          <Modal
            variant={
              dialog === "profile" || dialog === "manage"
                ? "hub"
                : dialog === "share"
                  ? "wide"
                  : "standard"
            }
            title={
              {
                host: "Hospedar sua sala",
                join: "Entrar em uma sala",
                profile: "Configurações",
                avatar: "Seu personagem",
                share: "Compartilhar sua tela",
                server: "Criar servidor",
                channel: "Criar canal",
                manage: "Gerenciar este espaço",
                diagnostics: "Diagnóstico de conexão",
                camera: "Compartilhar webcam",
              }[dialog]
            }
            close={() => {
              if (!busy) setDialog(null);
            }}
          >
            {dialog === "host" && (
              <form
                onSubmit={(e) =>
                  submit(e, async () => {
                    const info = await window.voxy.host({
                      address,
                      port,
                      name,
                    });
                    setHostInfo(info);
                  })
                }
              >
                <p>
                  O computador precisa permanecer ligado. Seus amigos usam o
                  convite e a mesma rede Radmin VPN.
                </p>
                <label>
                  Nome do primeiro servidor
                  <input
                    required
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  Endereço de escuta
                  <select
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  >
                    {addresses.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </label>
                <small>
                  {address === "127.0.0.1"
                    ? "Loopback: apenas este computador. Escolha o IP do Radmin VPN para seus amigos conectarem."
                    : "Prefira o IP 26.x do Radmin VPN. Configure o firewall somente para os amigos."}
                </small>
                <label>
                  Porta
                  <input
                    type="number"
                    min={1024}
                    max={65535}
                    value={port}
                    onChange={(e) => setPort(Number(e.target.value))}
                  />
                </label>
                <button className="primary" disabled={busy || !name.trim()}>
                  {busy ? "Iniciando…" : "Criar sala / Hospedar servidor"}
                </button>
              </form>
            )}
            {dialog === "join" && (
              <form
                onSubmit={(e) =>
                  submit(e, async () => {
                    engine.leave();
                    await window.voxy.saveProfile(profile);
                    await window.voxy.connect(invite.trim());
                    setHostInfo(undefined);
                  })
                }
              >
                <p>
                  Peça o convite ao host. Os dois computadores devem estar
                  conectados ao Radmin VPN.
                </p>
                <label>
                  Seu nome
                  <input
                    value={profile.name}
                    maxLength={60}
                    required
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  Convite
                  <input
                    value={invite}
                    required
                    maxLength={400}
                    placeholder="voxy://26.x.x.x:43120/segredo"
                    onChange={(e) => setInvite(e.target.value)}
                  />
                </label>
                <button className="primary" disabled={busy}>
                  {busy ? "Conectando…" : "Conectar à sala"}
                </button>
              </form>
            )}
            {dialog === "profile" && (
              <ProfileForm
                onCustomize={() => void open("avatar")}
                initialCategory={profileSection}
                room={room}
                scope={inbox.activeScope}
                onMicrophoneTest={(value) => engine.setMicrophoneTesting(value)}
                presenceSupported={!online || !!room.features?.presence}
                profile={profile}
                onDiagnostics={() => void open("diagnostics")}
                devices={devices}
                inputLevel={media.micLevelDb}
                busy={busy}
                onSave={(draft) => void run(() => savePreferences(draft), true)}
              />
            )}
            {dialog === "avatar" && (
              <Suspense
                fallback={<p role="status">Abrindo criador de personagens…</p>}
              >
                <AvatarCreator
                  value={profile.avatar3d}
                  name={profile.name}
                  onCancel={() => setDialog(null)}
                  onApply={async (avatar) => {
                    const base = await window.voxy.profile();
                    const saved = await window.voxy.saveProfile({
                      ...base,
                      avatar3d: avatar,
                    });
                    setProfile(saved);
                    engine.configurePreferences(saved);
                    setDialog(null);
                  }}
                />
              </Suspense>
            )}
            {dialog === "camera" && (
              <form
                onSubmit={(e) =>
                  submit(e, async () => {
                    await engine.startCamera(cameraDevice);
                    const saved = await window.voxy.saveProfile({
                      ...profile,
                      cameraDevice,
                    });
                    setProfile(saved);
                    engine.configurePreferences(saved);
                    setDevices(await navigator.mediaDevices.enumerateDevices());
                  })
                }
              >
                <p>
                  Sua câmera será transmitida para quem estiver no mesmo canal.
                  Voz e compartilhamento de tela continuam funcionando.
                </p>
                <label>
                  Câmera
                  <select
                    value={cameraDevice}
                    onChange={(e) => setCameraDevice(e.target.value)}
                  >
                    <option value="">Padrão do sistema</option>
                    {devices
                      .filter((d) => d.kind === "videoinput")
                      .map((d, i) => (
                        <option key={d.deviceId || i} value={d.deviceId}>
                          {d.label || "Câmera " + (i + 1)}
                        </option>
                      ))}
                  </select>
                </label>
                <button className="primary" disabled={busy}>
                  {busy ? "Abrindo câmera…" : "Ligar câmera selecionada"}
                </button>
              </form>
            )}
            {dialog === "share" && (
              <ShareForm
                sources={sources}
                source={source}
                setSource={setSource}
                quality={quality}
                setQuality={setQuality}
                systemAudio={systemAudio}
                setSystemAudio={setSystemAudio}
                busy={busy}
                onCancel={() => setDialog(null)}
                onShare={() =>
                  void run(async () => {
                    await engine.share(source, systemAudio, quality);
                    setWatch(selfId);
                  }, true)
                }
              />
            )}
            {(dialog === "server" || dialog === "channel") && (
              <form
                onSubmit={(e) =>
                  submit(e, () =>
                    dialog === "server"
                      ? command({ type: "server.create", name })
                      : command({
                          type: "channel.create",
                          serverId,
                          name,
                          kind,
                        }),
                  )
                }
              >
                <label>
                  Nome
                  <input
                    required
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoFocus
                  />
                </label>
                {dialog === "channel" && (
                  <label>
                    Tipo
                    <select
                      value={kind}
                      onChange={(e) =>
                        setKind(e.target.value as "text" | "voice")
                      }
                    >
                      <option value="voice">Voz</option>
                      <option value="text">Texto</option>
                    </select>
                  </label>
                )}
                <button className="primary" disabled={busy || !name.trim()}>
                  Criar {dialog === "server" ? "servidor" : "canal"}
                </button>
              </form>
            )}
            {dialog === "manage" && (
              <ServerManager
                room={room}
                serverId={serverId}
                ownerId={profile.id}
                isHost={!!me?.host}
                busy={busy}
                command={command}
                invite={hostInfo?.invite}
                close={() => setDialog(null)}
              />
            )}
            {dialog === "diagnostics" && (
              <div className="diagnostics">
                <button
                  onClick={() =>
                    void run(() =>
                      window.voxy.copy(
                        engine.diagnosticReport(appVersion, status),
                      ),
                    )
                  }
                >
                  Copiar diagnóstico seguro
                </button>
                <p>
                  Etapa: {callStageLabels[media.callStage ?? "idle"]}. O
                  relatório não inclui convites, credenciais, nomes, IPs ou
                  identificadores de dispositivos.
                </p>
                <details>
                  <summary>Etapas da conexão</summary>
                  <pre>
                    {media.callLog
                      ?.map((e) => `${e.at} ${e.stage} ${e.detail}`)
                      .join("\n")}
                  </pre>
                </details>
                <p>
                  Sinalização: <strong>{status}</strong>. Mídia direta, sem
                  STUN/TURN público.
                </p>
                {media.diagnostics.map((d) => (
                  <article key={d.id}>
                    <h3>
                      {
                        room.participants.find((p) => p.id === d.id)?.profile
                          .name
                      }
                    </h3>
                    <dl>
                      {Object.entries(d)
                        .filter(([key]) => key !== "id")
                        .map(([key, v]) => (
                          <div key={key}>
                            <dt>{key}</dt>
                            <dd>
                              {v ?? "—"}
                              {key === "rtt"
                                ? " ms"
                                : key === "kbps"
                                  ? " kbps"
                                  : ""}
                            </dd>
                          </div>
                        ))}
                    </dl>
                  </article>
                ))}
                {!media.diagnostics.length && (
                  <p>
                    Entre no mesmo canal de voz que um amigo para medir a mídia.
                  </p>
                )}
                <p className="hint">
                  ICE failed: verifique Radmin VPN, ACL e firewall UDP. Sem
                  conexão direta, este MVP não oferece relay. Após uma queda
                  temporária, o canal de voz é restaurado quando possível. Se a
                  mídia continuar indisponível, saia e entre no canal.
                </p>
              </div>
            )}
            {error && (
              <p className="modal-error" role="alert">
                {error}
              </p>
            )}
          </Modal>
        )}
      </div>
     </AvatarMotion.Provider>
    </AvatarImages.Provider>
  );
}
