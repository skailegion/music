use crate::models::{ScanResult, Track};
use lofty::config::ParseOptions;
use lofty::file::{AudioFile, TaggedFileExt};
use lofty::probe::Probe;
use lofty::tag::Accessor;
use rayon::prelude::*;
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

const SUPPORTED_EXTENSIONS: &[&str] = &["mp3", "flac", "wav", "m4a", "aac"];

fn is_supported_audio(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| SUPPORTED_EXTENSIONS.contains(&ext.to_lowercase().as_str()))
        .unwrap_or(false)
}

fn generate_track_id(path: &Path) -> String {
    let mut hasher = Sha256::new();
    hasher.update(path.to_string_lossy().as_bytes());
    hex::encode(hasher.finalize())[..16].to_string()
}

fn save_cover_to_cache(data: &[u8], cache_dir: &Path) -> Option<String> {
    let mut hasher = Sha256::new();
    hasher.update(data);
    let hash = hex::encode(hasher.finalize());
    let cover_file = cache_dir.join(format!("{}.jpg", hash));

    if !cover_file.exists() {
        if fs::write(&cover_file, data).is_err() {
            return None;
        }
    }

    cover_file.to_str().map(|s| s.to_string())
}

fn parse_single_track(path: &Path, cache_dir: &Path) -> Result<Track, String> {
    let probe = Probe::open(path)
        .map_err(|e| format!("Failed to open file {:?}: {}", path, e))?
        .options(ParseOptions::new().read_properties(true));

    let tagged_file = probe
        .read()
        .map_err(|e| format!("Failed to parse tags {:?}: {}", path, e))?;

    let properties = tagged_file.properties();
    let duration = properties.duration().as_secs_f64();

    let fallback_title = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Без названия")
        .to_string();

    let format = path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("audio")
        .to_uppercase();

    let mut title = fallback_title;
    let mut artist = String::from("Неизвестный исполнитель");
    let mut album = String::from("Неизвестный альбом");
    let mut track_number = None;
    let mut cover_path = None;

    if let Some(tag) = tagged_file.primary_tag().or_else(|| tagged_file.first_tag()) {
        if let Some(t) = tag.title() {
            if !t.trim().is_empty() {
                title = t.to_string();
            }
        }
        if let Some(a) = tag.artist() {
            if !a.trim().is_empty() {
                artist = a.to_string();
            }
        }
        if let Some(al) = tag.album() {
            if !al.trim().is_empty() {
                album = al.to_string();
            }
        }
        track_number = tag.track();

        if let Some(picture) = tag.pictures().first() {
            cover_path = save_cover_to_cache(picture.data(), cache_dir);
        }
    }

    Ok(Track {
        id: generate_track_id(path),
        path: path.to_string_lossy().to_string(),
        title,
        artist,
        album,
        duration,
        cover_path,
        track_number,
        format,
    })
}

pub fn scan_directories(folders: Vec<String>, cache_dir: PathBuf) -> ScanResult {
    let _ = fs::create_dir_all(&cache_dir);

    let mut audio_files: Vec<PathBuf> = Vec::new();

    for folder in &folders {
        for entry in WalkDir::new(folder)
            .follow_links(true)
            .into_iter()
            .filter_map(|e| e.ok())
        {
            let path = entry.path();
            if path.is_file() && is_supported_audio(path) {
                audio_files.push(path.to_path_buf());
            }
        }
    }

    audio_files.sort();
    audio_files.dedup();

    let results: Vec<Result<Track, String>> = audio_files
        .par_iter()
        .map(|path| parse_single_track(path, &cache_dir))
        .collect();

    let mut tracks = Vec::with_capacity(results.len());
    let mut total_errors = 0;

    for res in results {
        match res {
            Ok(track) => tracks.push(track),
            Err(_) => total_errors += 1,
        }
    }

    tracks.sort_by(|a, b| {
        a.artist
            .to_lowercase()
            .cmp(&b.artist.to_lowercase())
            .then_with(|| a.album.to_lowercase().cmp(&b.album.to_lowercase()))
            .then_with(|| a.track_number.unwrap_or(999).cmp(&b.track_number.unwrap_or(999)))
            .then_with(|| a.title.to_lowercase().cmp(&b.title.to_lowercase()))
    });

    ScanResult {
        tracks,
        scanned_folders: folders,
        total_errors,
    }
}
