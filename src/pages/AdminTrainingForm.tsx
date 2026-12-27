import { useState, useEffect } from "react";
import { useParams, useNavigate, Link, Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Crown, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { timersTotalSeconds } from "@/lib/drills";
import { EXPERIENCE_LEVELS } from "@/lib/gamification";
import { categoryLabel } from "@/lib/labels";
import { useThumbnailUrls } from "@/hooks/useThumbnailUrls";
import { uploadThumbnail } from "@/lib/thumbnails";
import { cn } from "@/lib/utils";

type VideoType = "upload" | "youtube" | "vimeo" | "image";

interface Drill {
  title: string;
  reps: string;
  is_premium?: boolean;
  intro_video_url?: string;
  intro_video_type?: VideoType;
  exercise_video_url?: string;
  exercise_video_type?: VideoType;
  duration_seconds?: number;
  sets?: number;
  rest_seconds?: number;
}

const AdminTrainingForm = () => {
  const { id } = useParams();
  const isEdit = !!id && id !== "new";
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [level, setLevel] = useState<string>("beginner");
  const [duration, setDuration] = useState(15);
  const [xpReward, setXpReward] = useState(50);
  
  const [videoType, setVideoType] = useState<VideoType>("youtube");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const thumbnailPreview = useThumbnailUrls([thumbnailUrl])[thumbnailUrl ?? ""];
  const [introVideoType, setIntroVideoType] = useState<VideoType>("upload");
  const [introVideoUrl, setIntroVideoUrl] = useState("");
  const [equipment, setEquipment] = useState("");
  const [drills, setDrills] = useState<Drill[]>([{ title: "", reps: "" }]);
  const [isPublished, setIsPublished] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [trainingGroup, setTrainingGroup] = useState<"fisico" | "tecnico" | "aquecimento" | "alongamento">("tecnico");
  const [warmupSubcategoryId, setWarmupSubcategoryId] = useState<string>("");
  const [stretchingSubcategoryId, setStretchingSubcategoryId] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [uploadingIntro, setUploadingIntro] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drillUploading, setDrillUploading] = useState<Record<string, boolean>>({});

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("*").order("sort_order");
      return data ?? [];
    },
  });

  const { data: warmupSubs } = useQuery({
    queryKey: ["warmup-subcategories-admin"],
    queryFn: async () => {
      const { data } = await supabase
        .from("warmup_subcategories")
        .select("*")
        .order("sort_order");
      return data ?? [];
    },
  });

  const { data: stretchingSubs } = useQuery({
    queryKey: ["stretching-subcategories-admin"],
    queryFn: async () => {
      const { data } = await supabase
        .from("stretching_subcategories")
        .select("*")
        .order("sort_order");
      return data ?? [];
    },
  });

  const { data: existing, isLoading: loadingExisting } = useQuery({
    queryKey: ["admin-training", id],
    enabled: isEdit,
    queryFn: async () => {
      const { data, error } = await supabase.from("trainings").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (existing) {
      setTitle(existing.title ?? "");
      setDescription(existing.description ?? "");
      setCategoryId(existing.category_id ?? "");
      setLevel(existing.level ?? "beginner");
      setDuration(existing.duration_minutes ?? 15);
      setXpReward(existing.xp_reward ?? 50);
      
      setVideoType((existing.video_type as VideoType) ?? "youtube");
      setVideoUrl(existing.video_url ?? "");
      setThumbnailUrl(existing.thumbnail_url ?? null);
      setIntroVideoType(((existing as any).intro_video_type as VideoType) ?? "upload");
      setIntroVideoUrl((existing as any).intro_video_url ?? "");
      setEquipment((existing.equipment ?? []).join(", "));
      const d = (existing.drills as unknown as Drill[]) ?? [];
      setDrills(
        d.length
          ? d.map((x) => ({
              title: x.title ?? "",
              reps: x.reps ?? "",
              is_premium: !!x.is_premium,
              intro_video_url: x.intro_video_url ?? "",
              intro_video_type: (x.intro_video_type as VideoType) ?? "upload",
              exercise_video_url: x.exercise_video_url ?? "",
              exercise_video_type: (x.exercise_video_type as VideoType) ?? "upload",
              duration_seconds: x.duration_seconds ?? 20,
              sets: x.sets ?? 1,
              rest_seconds: x.rest_seconds ?? 15,
            }))
          : [{ title: "", reps: "", is_premium: false }],
      );
      setIsPublished(existing.is_published ?? true);
      setIsPremium((existing as any).is_premium ?? false);
      setTrainingGroup(((existing as any).training_group as any) ?? "tecnico");
      setWarmupSubcategoryId(((existing as any).warmup_subcategory_id as string) ?? "");
      setStretchingSubcategoryId(((existing as any).stretching_subcategory_id as string) ?? "");
    }
  }, [existing]);

  if (!user) return <Navigate to="/auth" replace />;
  if (adminLoading || (isEdit && loadingExisting)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!isAdmin) return <Navigate to="/admin" replace />;

  const uploadVideoFile = async (file: File, target: "main" | "intro", asImage = false) => {
    if (!file) return;
    const maxSize = asImage ? 10 * 1024 * 1024 : 200 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(asImage ? t("adminForm.fileTooBigImage") : t("adminForm.fileTooBig"));
      return;
    }
    if (target === "main") setUploading(true);
    else setUploadingIntro(true);
    const ext = file.name.split(".").pop();
    const path = `${user.id}/${target === "intro" ? "intro-" : ""}${asImage ? "img-" : ""}${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("training-videos")
      .upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) {
      toast.error(t("adminForm.uploadFailed") + upErr.message);
      if (target === "main") setUploading(false);
      else setUploadingIntro(false);
      return;
    }
    // Store the bare storage path. The private bucket is served via signed URLs only.
    if (target === "main") {
      setVideoUrl(path);
      setVideoType(asImage ? "image" : "upload");
      // Versão leve da capa para as listas; se falhar, o treino guarda-se na mesma sem ela.
      if (asImage) {
        setThumbnailUrl(
          await uploadThumbnail(file).catch((e) => {
            console.error("thumbnail failed", e);
            return null;
          }),
        );
      }
      setUploading(false);
    } else {
      setIntroVideoUrl(path);
      setIntroVideoType("upload");
      setUploadingIntro(false);
    }
    toast.success(t("adminForm.videoLoaded"));
  };

  const handleVideoFile = (file: File) => uploadVideoFile(file, "main", videoType === "image");
  const handleIntroVideoFile = (file: File) => uploadVideoFile(file, "intro");


  const uploadDrillVideo = async (
    file: File,
    drillIdx: number,
    field: "intro_video_url" | "exercise_video_url",
  ) => {
    if (!file) return;
    if (file.size > 200 * 1024 * 1024) {
      toast.error(t("adminForm.fileTooBig"));
      return;
    }
    const key = `${drillIdx}-${field}`;
    setDrillUploading((s) => ({ ...s, [key]: true }));
    const ext = file.name.split(".").pop();
    const path = `${user.id}/drill-${drillIdx}-${field === "intro_video_url" ? "intro" : "ex"}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("training-videos")
      .upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) {
      toast.error(t("adminForm.uploadFailed") + upErr.message);
      setDrillUploading((s) => ({ ...s, [key]: false }));
      return;
    }
    const n = [...drills];
    n[drillIdx] = {
      ...n[drillIdx],
      [field]: path,
      [field === "intro_video_url" ? "intro_video_type" : "exercise_video_type"]: "upload",
    };
    setDrills(n);
    setDrillUploading((s) => ({ ...s, [key]: false }));
    toast.success(t("adminForm.videoLoaded"));
  };

  const save = async () => {
    if (!title.trim()) return toast.error(t("adminForm.titleRequired"));
    if (!videoUrl.trim()) return toast.error(t("adminForm.videoRequired"));
    if (!categoryId) return toast.error(t("adminForm.categoryRequired"));

    setSaving(true);
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      category_id: categoryId,
      level: level as any,
      duration_minutes: duration,
      xp_reward: xpReward,
      
      video_type: videoType as any,
      video_url: videoUrl.trim(),
      thumbnail_url: thumbnailUrl,
      intro_video_url: introVideoUrl.trim() || null,
      intro_video_type: introVideoUrl.trim() ? (introVideoType as any) : null,
      equipment: equipment
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean),
      drills: drills
        .filter((d) => d.title.trim())
        .map((d) => ({
          title: d.title.trim(),
          reps: d.reps,
          is_premium: !!d.is_premium,
          intro_video_url: d.intro_video_url?.trim() || null,
          intro_video_type: d.intro_video_url?.trim() ? d.intro_video_type ?? "upload" : null,
          exercise_video_url: d.exercise_video_url?.trim() || null,
          exercise_video_type: d.exercise_video_url?.trim() ? d.exercise_video_type ?? "upload" : null,
          duration_seconds: d.duration_seconds ?? 20,
          sets: d.sets ?? 1,
          rest_seconds: d.rest_seconds ?? 15,
        })) as any,
      is_published: isPublished,
      is_premium: isPremium,
      training_group: trainingGroup as any,
      warmup_subcategory_id: trainingGroup === "aquecimento" && warmupSubcategoryId ? warmupSubcategoryId : null,
      stretching_subcategory_id: trainingGroup === "alongamento" && stretchingSubcategoryId ? stretchingSubcategoryId : null,
    };

    const { error } = isEdit
      ? await supabase.from("trainings").update(payload).eq("id", id!)
      : await supabase.from("trainings").insert(payload);

    setSaving(false);
    if (error) {
      toast.error(`${t("common.error")}: ${error.message}`);
      return;
    }
    toast.success(isEdit ? t("adminForm.updated") : t("adminForm.created"));
    ["training-catalog", "admin-trainings", "admin-training", "training"].forEach((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    );
    navigate("/admin");
  };

  return (
    <div className="space-y-5 px-5 pt-16 pb-10">
      <header className="flex items-center gap-3">
        <Link to="/admin">
          <Button size="icon" variant="ghost">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="font-display text-2xl">{isEdit ? t("adminForm.editTitle") : t("adminForm.newTitle")}</h1>
      </header>

      <Card className="gradient-card border-border/60">
        <CardContent className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>{t("adminForm.titleLabel")}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("adminForm.descLabel")}</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={1000}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("adminForm.group")}</Label>
            <Select value={trainingGroup} onValueChange={(v) => setTrainingGroup(v as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fisico">{t("trainings.group.fisico")}</SelectItem>
                <SelectItem value="tecnico">{t("trainings.group.tecnico")}</SelectItem>
                <SelectItem value="aquecimento">{t("trainings.group.aquecimento")}</SelectItem>
                <SelectItem value="alongamento">{t("trainings.group.alongamento")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {trainingGroup === "aquecimento" && (
            <div className="space-y-1.5">
              <Label>{t("adminForm.warmupSub")}</Label>
              <Select value={warmupSubcategoryId} onValueChange={setWarmupSubcategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder={t("adminForm.chooseSub")} />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("group.geral")}</div>
                  {(warmupSubs ?? []).filter((s) => s.parent === "geral").map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                  <div className="mt-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("group.gk")}</div>
                  {(warmupSubs ?? []).filter((s) => s.parent === "gk").map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {trainingGroup === "alongamento" && (
            <div className="space-y-1.5">
              <Label>{t("adminForm.stretchSub")}</Label>
              <Select value={stretchingSubcategoryId} onValueChange={setStretchingSubcategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder={t("adminForm.chooseSub")} />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("group.alongamentos")}</div>
                  {(stretchingSubs ?? []).filter((s) => s.parent === "alongamentos").map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                  <div className="mt-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t("group.recuperacao")}</div>
                  {(stretchingSubs ?? []).filter((s) => s.parent === "recuperacao").map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("adminForm.categoryLabel")}</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder={t("adminForm.categoryPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {(categories ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {categoryLabel(t, c.slug, c.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("adminForm.levelLabel")}</Label>
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPERIENCE_LEVELS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {t(`level.${l.value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("adminForm.durationLabel")}</Label>
              <Input
                type="number"
                min={1}
                max={240}
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("adminForm.xpLabel")}</Label>
              <Input
                type="number"
                min={0}
                max={1000}
                value={xpReward}
                onChange={(e) => setXpReward(parseInt(e.target.value) || 0)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="gradient-card border-border/60">
        <CardContent className="space-y-4 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("adminForm.video")}</p>
          <div className="grid grid-cols-4 gap-2">
            {(["upload", "image", "youtube", "vimeo"] as VideoType[]).map((v) => (
              <button
                key={v}
                onClick={() => setVideoType(v)}
                className={`rounded-lg border px-2 py-2 text-xs font-semibold capitalize transition ${
                  videoType === v
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-muted/30 text-muted-foreground"
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {videoType === "upload" || videoType === "image" ? (
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/20 p-6 text-sm text-muted-foreground transition hover:bg-muted/40">
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> {t("adminForm.uploading")}
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" /> {t("adminForm.chooseFile")}
                  </>
                )}
                <input
                  type="file"
                  accept={videoType === "image" ? "image/*" : "video/*"}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleVideoFile(f);
                  }}
                  disabled={uploading}
                />
              </label>
              {thumbnailPreview && videoType === "image" && (
                <img src={thumbnailPreview} alt="" className="aspect-video w-full rounded-xl object-cover" />
              )}
              {videoUrl && (
                <p className="break-all text-xs text-muted-foreground">URL: {videoUrl}</p>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>{t("adminForm.embedUrl")} ({videoType})</Label>
              <Input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder={
                  videoType === "youtube"
                    ? "https://www.youtube.com/embed/..."
                    : "https://player.vimeo.com/video/..."
                }
              />
              <p className="text-[11px] text-muted-foreground">
                {t("adminForm.embedHint")}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="gradient-card border-border/60">
        <CardContent className="space-y-4 p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("adminForm.introVideo")}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("adminForm.introVideoHint")}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(["upload", "youtube", "vimeo"] as VideoType[]).map((v) => (
              <button
                key={v}
                onClick={() => setIntroVideoType(v)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                  introVideoType === v
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-muted/30 text-muted-foreground"
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {introVideoType === "upload" ? (
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/20 p-6 text-sm text-muted-foreground transition hover:bg-muted/40">
                {uploadingIntro ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> {t("adminForm.uploading")}
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" /> {t("adminForm.chooseFile")}
                  </>
                )}
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleIntroVideoFile(f);
                  }}
                  disabled={uploadingIntro}
                />
              </label>
              {introVideoUrl && (
                <div className="flex items-start justify-between gap-2">
                  <p className="break-all text-xs text-muted-foreground">URL: {introVideoUrl}</p>
                  <button
                    onClick={() => setIntroVideoUrl("")}
                    className="flex-shrink-0 text-xs text-destructive hover:underline"
                  >
                    {t("adminForm.removeIntro")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>{t("adminForm.embedUrl")} ({introVideoType})</Label>
              <Input
                value={introVideoUrl}
                onChange={(e) => setIntroVideoUrl(e.target.value)}
                placeholder={
                  introVideoType === "youtube"
                    ? "https://www.youtube.com/embed/..."
                    : "https://player.vimeo.com/video/..."
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="gradient-card border-border/60">
        <CardContent className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label>{t("adminForm.equipmentLabel")}</Label>
            <Input
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              placeholder={t("adminForm.equipmentPlaceholder")}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{t("adminForm.drills")}</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDrills([...drills, { title: "", reps: "", is_premium: false }])}
              >
                <Plus className="h-3.5 w-3.5" /> {t("adminForm.add")}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {t("adminForm.drillsHint")}
            </p>
            <p className="text-[11px] text-muted-foreground">{t("adminForm.videoFormat")}</p>
            {drills.some((d) => d.title.trim()) && (
              <p className="rounded-lg bg-muted/40 p-2.5 text-xs">
                {t("adminForm.timersTotal", {
                  minutes: Math.max(1, Math.round(timersTotalSeconds(drills.filter((d) => d.title.trim())) / 60)),
                })}
              </p>
            )}
            {drills.map((d, i) => (
              <div
                key={i}
                className={cn(
                  "space-y-2 rounded-lg border p-2.5 transition",
                  d.is_premium ? "border-primary/40 bg-primary/5" : "border-border/60 bg-muted/20",
                )}
              >
                <div className="flex gap-2">
                  <Input
                    placeholder={t("adminForm.drillTitle")}
                    value={d.title}
                    onChange={(e) => {
                      const n = [...drills];
                      n[i].title = e.target.value;
                      setDrills(n);
                    }}
                  />
                  <Input
                    className="w-28"
                    placeholder={t("adminForm.drillReps")}
                    value={d.reps}
                    onChange={(e) => {
                      const n = [...drills];
                      n[i].reps = e.target.value;
                      setDrills(n);
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="flex-shrink-0 text-destructive"
                    onClick={() => setDrills(drills.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-1.5 text-xs">
                    <Crown
                      className={cn(
                        "h-3.5 w-3.5",
                        d.is_premium ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <span className={d.is_premium ? "font-semibold text-primary" : "text-muted-foreground"}>
                      {d.is_premium ? t("adminForm.drillPremium") : t("adminForm.drillFree")}
                    </span>
                  </div>
                  <Switch
                    checked={!!d.is_premium}
                    onCheckedChange={(v) => {
                      const n = [...drills];
                      n[i].is_premium = v;
                      setDrills(n);
                    }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-md border border-border/40 bg-background/40 p-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t("adminForm.drillSeconds")}</Label>
                    <Input
                      type="number"
                      min={5}
                      max={600}
                      className="h-8 text-xs"
                      value={d.duration_seconds ?? 20}
                      onChange={(e) => {
                        const n = [...drills];
                        n[i].duration_seconds = parseInt(e.target.value) || 20;
                        setDrills(n);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t("adminForm.drillSets")}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      className="h-8 text-xs"
                      value={d.sets ?? 1}
                      onChange={(e) => {
                        const n = [...drills];
                        n[i].sets = parseInt(e.target.value) || 1;
                        setDrills(n);
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t("adminForm.drillRest")}</Label>
                    <Input
                      type="number"
                      min={0}
                      max={600}
                      className="h-8 text-xs"
                      value={d.rest_seconds ?? 15}
                      onChange={(e) => {
                        const n = [...drills];
                        n[i].rest_seconds = parseInt(e.target.value) || 0;
                        setDrills(n);
                      }}
                    />
                  </div>
                </div>
                {(["intro_video_url", "exercise_video_url"] as const).map((field) => {
                  const typeField = field === "intro_video_url" ? "intro_video_type" : "exercise_video_type";
                  const url = (d[field] as string) || "";
                  const vType = (d[typeField] as VideoType) || "upload";
                  const labelKey = field === "intro_video_url" ? "adminForm.drillIntroVideo" : "adminForm.drillExerciseVideo";
                  const uploadKey = `${i}-${field}`;
                  const isUp = !!drillUploading[uploadKey];
                  return (
                    <div key={field} className="space-y-1.5 rounded-md border border-border/40 bg-background/40 p-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t(labelKey)}
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(["upload", "youtube", "vimeo"] as VideoType[]).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => {
                              const n = [...drills];
                              (n[i] as any)[typeField] = v;
                              setDrills(n);
                            }}
                            className={`rounded-md border px-2 py-1 text-[10px] font-semibold capitalize transition ${
                              vType === v
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border bg-muted/20 text-muted-foreground"
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                      {vType === "upload" ? (
                        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-border bg-muted/10 p-2 text-[11px] text-muted-foreground transition hover:bg-muted/30">
                          {isUp ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" /> {t("adminForm.uploading")}
                            </>
                          ) : (
                            <>
                              <Upload className="h-3 w-3" /> {url ? t("adminForm.replaceFile") : t("adminForm.chooseFile")}
                            </>
                          )}
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) uploadDrillVideo(f, i, field);
                            }}
                            disabled={isUp}
                          />
                        </label>
                      ) : (
                        <Input
                          value={url}
                          onChange={(e) => {
                            const n = [...drills];
                            (n[i] as any)[field] = e.target.value;
                            setDrills(n);
                          }}
                          placeholder={
                            vType === "youtube"
                              ? "https://www.youtube.com/embed/..."
                              : "https://player.vimeo.com/video/..."
                          }
                          className="h-8 text-xs"
                        />
                      )}
                      {url && (
                        <div className="flex items-center justify-between gap-2">
                          <p className="break-all text-[10px] text-muted-foreground">{url.length > 50 ? `…${url.slice(-50)}` : url}</p>
                          <button
                            type="button"
                            onClick={() => {
                              const n = [...drills];
                              (n[i] as any)[field] = "";
                              setDrills(n);
                            }}
                            className="flex-shrink-0 text-[10px] text-destructive hover:underline"
                          >
                            {t("adminForm.removeIntro")}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3">
            <div>
              <p className="text-sm font-semibold">{t("adminForm.published")}</p>
              <p className="text-xs text-muted-foreground">{t("adminForm.publishedDesc")}</p>
            </div>
            <Switch checked={isPublished} onCheckedChange={setIsPublished} />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-primary/40 bg-primary/5 p-3">
            <div className="flex items-start gap-2">
              <Crown className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
              <div>
                <p className="text-sm font-semibold">{t("adminForm.premiumExercise")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("adminForm.premiumExerciseDesc")}
                </p>
              </div>
            </div>
            <Switch checked={isPremium} onCheckedChange={setIsPremium} />
          </div>
        </CardContent>
      </Card>

      <Button onClick={save} disabled={saving || uploading} className="w-full" size="lg">
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        {isEdit ? t("adminForm.saveChanges") : t("adminForm.create")}
      </Button>
    </div>
  );
};

export default AdminTrainingForm;
