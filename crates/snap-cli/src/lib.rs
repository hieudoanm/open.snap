#![forbid(unsafe_code)]

use serde::Serialize;
use snap_core::{CaptureMedia, CaptureMode, CaptureSurface, Rect};

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct ModeInfo {
    pub slug: &'static str,
    pub label: &'static str,
    pub description: &'static str,
    pub surface: CaptureSurface,
    pub media: CaptureMedia,
}

pub fn modes() -> Vec<ModeInfo> {
    CaptureMode::ALL
        .iter()
        .map(|mode| ModeInfo {
            slug: mode.slug(),
            label: mode.label(),
            description: mode.description(),
            surface: mode.surface(),
            media: mode.media(),
        })
        .collect()
}

pub fn mode_lines() -> Vec<String> {
    CaptureMode::ALL
        .iter()
        .map(|mode| format!("{:15}  {}", mode.slug(), mode.description()))
        .collect()
}

pub fn parse_rect(value: &str) -> Result<Rect, String> {
    let parts: Vec<&str> = value.split(',').collect();
    if parts.len() != 4 {
        return Err("expected x,y,width,height".to_string());
    }

    let numbers = parts
        .iter()
        .map(|part| {
            part.trim()
                .parse::<f64>()
                .map_err(|_| format!("`{part}` is not a number"))
        })
        .collect::<Result<Vec<_>, _>>()?;

    let rect = Rect {
        x: numbers[0],
        y: numbers[1],
        width: numbers[2],
        height: numbers[3],
    };
    if rect.width <= 0.0 || rect.height <= 0.0 {
        return Err("width and height must be greater than zero".to_string());
    }
    if !rect.x.is_finite()
        || !rect.y.is_finite()
        || !rect.width.is_finite()
        || !rect.height.is_finite()
    {
        return Err("region values must be finite".to_string());
    }

    Ok(rect)
}

#[cfg(test)]
mod tests {
    use super::{mode_lines, modes, parse_rect};

    #[test]
    fn lists_every_capture_mode() {
        let lines = mode_lines();
        assert_eq!(lines.len(), 4);
        assert!(lines[0].contains("visible-photo"));
        assert!(lines[3].contains("full-page-video"));
    }

    #[test]
    fn modes_are_machine_serializable() {
        let value = serde_json::to_value(modes()).unwrap();
        assert_eq!(value[0]["slug"], "visible-photo");
        assert_eq!(value[0]["surface"], "visible");
        assert_eq!(value[0]["media"], "photo");
    }

    #[test]
    fn parses_rectangles() {
        let rect = parse_rect("1,2.5,300,400").unwrap();
        assert_eq!(rect.x, 1.0);
        assert_eq!(rect.y, 2.5);
        assert_eq!(rect.width, 300.0);
        assert_eq!(rect.height, 400.0);
    }

    #[test]
    fn rejects_invalid_rectangles() {
        assert!(parse_rect("1,2,3").is_err());
        assert!(parse_rect("1,2,0,4").is_err());
        assert!(parse_rect("1,2,no,4").is_err());
    }
}
