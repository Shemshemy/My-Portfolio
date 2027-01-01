"""Portfolio content routes. Mount the admin router with your app's existing access dependency."""
import io
import os
import re
import time
from datetime import date
from pathlib import Path
from typing import Callable, Literal
from urllib.parse import quote

import boto3
import psycopg
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from PIL import Image, ImageOps, UnidentifiedImageError
from psycopg.rows import dict_row
from pydantic import BaseModel, Field

Category = Literal["Data & ML", "Full-Stack & UI/UX"]
Status = Literal["draft", "published"]
RefStatus = Literal["Sent", "Viewed", "Replied", "Closed"]
Event = Literal["view", "project_click", "cv_download"]
Slug = str
MAX_UPLOAD = 15 * 1024 * 1024


def db():
    return psycopg.connect(os.environ["DATABASE_URL"], row_factory=dict_row)


def slug_value(value: str) -> str:
    value = value.strip().lower()
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value) or len(value) > 80:
        raise HTTPException(422, "Use a slug of up to 80 lowercase letters, numbers and hyphens")
    return value


def store_file(key: str, data: bytes, content_type: str) -> str:
    client = boto3.client(
        "s3", endpoint_url=os.environ["R2_ENDPOINT_URL"],
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
    )
    client.put_object(Bucket=os.environ["R2_BUCKET"], Key=key, Body=data,
                      ContentType=content_type, CacheControl="no-cache")
    return os.environ["R2_PUBLIC_BASE_URL"].rstrip("/") + "/" + quote(key)


def read_upload(file: UploadFile) -> bytes:
    data = file.file.read(MAX_UPLOAD + 1)
    if not data or len(data) > MAX_UPLOAD:
        raise HTTPException(413, "File must be between 1 byte and 15 MB")
    return data


class Settings(BaseModel):
    availability: Literal["available", "remote", "booked"]
    booked_until: date | None = None


class Project(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    category: Category
    stack_tags: list[str] = Field(default_factory=list)
    live_url: str | None = None
    github_url: str | None = None
    problem: str = ""
    architecture: str = ""
    outcome: str = ""
    status: Status = "draft"
    sort_order: int = 0


class Track(BaseModel):
    hero_subheadline: str
    project_ids: list[int] = Field(default_factory=list)


class Outreach(BaseModel):
    slug: str
    status: RefStatus = "Sent"


class ReferralEvent(BaseModel):
    slug: str
    event_type: Event


def create_dashboard_router(admin_dependency: Callable) -> APIRouter:
    router = APIRouter(dependencies=[Depends(admin_dependency)])

    @router.get("/admin", include_in_schema=False)
    def dashboard():
        return FileResponse(Path(__file__).with_name("admin.html"), media_type="text/html")

    return router


def create_admin_router(admin_dependency: Callable) -> APIRouter:
    """Pass the host application's admin access dependency when mounting this router."""
    router = APIRouter(prefix="/admin/api", dependencies=[Depends(admin_dependency)])

    @router.get("/settings")
    def get_settings():
        with db() as conn:
            return conn.execute("select * from site_settings where id=1").fetchone()

    @router.put("/settings")
    def update_settings(item: Settings):
        if item.availability == "booked" and not item.booked_until:
            raise HTTPException(422, "Choose a booked-until date")
        with db() as conn:
            return conn.execute(
                "update site_settings set availability=%s, booked_until=%s, updated_at=now() where id=1 returning *",
                (item.availability, item.booked_until if item.availability == "booked" else None)
            ).fetchone()

    @router.post("/resume")
    def upload_resume(file: UploadFile = File(...)):
        data = read_upload(file)
        if not data.startswith(b"%PDF-"):
            raise HTTPException(422, "Choose a PDF file")
        url = store_file("resume.pdf", data, "application/pdf") + "?v=" + str(time.time_ns())
        with db() as conn:
            return conn.execute(
                "update site_settings set resume_url=%s, updated_at=now() where id=1 returning *", (url,)
            ).fetchone()

    @router.get("/projects")
    def list_projects():
        with db() as conn:
            return conn.execute("select * from projects order by sort_order, id").fetchall()

    @router.post("/projects", status_code=201)
    def create_project(item: Project):
        with db() as conn:
            return conn.execute(
                """insert into projects (title,category,stack_tags,live_url,github_url,problem,architecture,outcome,status,sort_order)
                   values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) returning *""",
                tuple(item.model_dump().values())
            ).fetchone()

    @router.put("/projects/{project_id}")
    def update_project(project_id: int, item: Project):
        with db() as conn:
            row = conn.execute(
                """update projects set title=%s,category=%s,stack_tags=%s,live_url=%s,github_url=%s,
                   problem=%s,architecture=%s,outcome=%s,status=%s,sort_order=%s,updated_at=now()
                   where id=%s returning *""", (*item.model_dump().values(), project_id)
            ).fetchone()
            if not row:
                raise HTTPException(404, "Project not found")
            return row

    @router.delete("/projects/{project_id}", status_code=204)
    def delete_project(project_id: int):
        with db() as conn:
            if not conn.execute("delete from projects where id=%s returning id", (project_id,)).fetchone():
                raise HTTPException(404, "Project not found")

    @router.post("/projects/{project_id}/image")
    def upload_image(project_id: int, file: UploadFile = File(...)):
        data = read_upload(file)
        try:
            with Image.open(io.BytesIO(data)) as image:
                image = ImageOps.exif_transpose(image)
                image.thumbnail((2400, 1800))
                image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
                output = io.BytesIO()
                image.save(output, "WEBP", quality=85, method=6)
        except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
            raise HTTPException(422, "Choose a supported image")
        with db() as conn:
            if not conn.execute("select id from projects where id=%s", (project_id,)).fetchone():
                raise HTTPException(404, "Project not found")
            url = store_file(f"projects/{project_id}/{time.time_ns()}.webp", output.getvalue(), "image/webp")
            return conn.execute(
                "update projects set image_url=%s,updated_at=now() where id=%s returning *", (url, project_id)
            ).fetchone()

    @router.get("/tracks")
    def list_tracks():
        with db() as conn:
            tracks = conn.execute("select * from tracks order by slug").fetchall()
            for track in tracks:
                track["project_ids"] = [r["project_id"] for r in conn.execute(
                    "select project_id from track_projects where track_slug=%s order by sort_order, project_id",
                    (track["slug"],)
                ).fetchall()]
            return tracks

    @router.put("/tracks/{slug}")
    def save_track(slug: str, item: Track):
        slug = slug_value(slug)
        if len(set(item.project_ids)) != len(item.project_ids):
            raise HTTPException(422, "Duplicate project IDs")
        with db() as conn:
            if item.project_ids:
                count = conn.execute("select count(*) as n from projects where id=any(%s)", (item.project_ids,)).fetchone()["n"]
                if count != len(item.project_ids):
                    raise HTTPException(422, "Unknown project ID")
            conn.execute("""insert into tracks (slug,hero_subheadline) values (%s,%s)
                on conflict (slug) do update set hero_subheadline=excluded.hero_subheadline""", (slug, item.hero_subheadline))
            conn.execute("delete from track_projects where track_slug=%s", (slug,))
            for position, project_id in enumerate(item.project_ids):
                conn.execute("insert into track_projects values (%s,%s,%s)", (slug, project_id, position))
            return {"slug": slug, **item.model_dump()}

    @router.get("/outreach")
    def list_outreach():
        with db() as conn:
            return conn.execute("""select o.slug,o.status,
                count(*) filter (where e.event_type='view') as total_views,
                count(*) filter (where e.event_type='project_click') as project_clicks,
                count(*) filter (where e.event_type='cv_download') as cv_downloads,
                max(e.visited_at) as last_visited
                from outreach o left join referral_events e on e.ref_slug=o.slug
                group by o.slug order by o.created_at desc""").fetchall()

    @router.post("/outreach", status_code=201)
    def create_outreach(item: Outreach):
        slug = slug_value(item.slug)
        with db() as conn:
            row = conn.execute("insert into outreach (slug,status) values (%s,%s) on conflict do nothing returning *",
                               (slug, item.status)).fetchone()
            if not row:
                raise HTTPException(409, "That referral slug already exists")
            return row

    @router.put("/outreach/{slug}")
    def update_outreach(slug: str, item: Outreach):
        with db() as conn:
            row = conn.execute("update outreach set status=%s where slug=%s returning *", (item.status, slug)).fetchone()
            if not row:
                raise HTTPException(404, "Referral not found")
            return row

    return router


public_router = APIRouter(prefix="/api/portfolio")


@public_router.get("")
def public_portfolio(track: str | None = None):
    with db() as conn:
        settings = conn.execute("select availability,booked_until,resume_url from site_settings where id=1").fetchone()
        preset = conn.execute("select * from tracks where slug=%s", (track,)).fetchone() if track else None
        if preset:
            projects = conn.execute("""select p.* from track_projects t join projects p on p.id=t.project_id
                where t.track_slug=%s and p.status='published' order by t.sort_order,p.id""", (track,)).fetchall()
        else:
            projects = conn.execute("select * from projects where status='published' order by sort_order,id").fetchall()
        return {"settings": settings, "track": preset, "projects": projects}


@public_router.post("/events", status_code=204)
def record_event(item: ReferralEvent):
    with db() as conn:
        conn.execute("""insert into referral_events (ref_slug,event_type)
            select slug,%s from outreach where slug=%s""", (item.event_type, item.slug))
