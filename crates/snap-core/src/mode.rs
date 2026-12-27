use serde::{Deserialize, Serialize};

/// Browser/page surface described by a capture mode.
#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum CaptureSurface {
    Visible,
    FullPage,
}

impl CaptureSurface {
    pub fn label(self) -> &'static str {
        match self {
            Self::Visible => "Visible",
            Self::FullPage => "Full page",
        }
    }
}

/// Media produced by a capture mode.
#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum CaptureMedia {
    Photo,
    Video,
}

impl CaptureMedia {
    pub fn label(self) -> &'static str {
        match self {
            Self::Photo => "Photo",
            Self::Video => "Video",
        }
    }
}

/// Product-level capture modes shared by Open Snap clients.
#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum CaptureMode {
    VisiblePhoto,
    FullPagePhoto,
    VisibleVideo,
    FullPageVideo,
}

impl CaptureMode {
    pub const ALL: [Self; 4] = [
        Self::VisiblePhoto,
        Self::FullPagePhoto,
        Self::VisibleVideo,
        Self::FullPageVideo,
    ];

    pub fn slug(self) -> &'static str {
        match self {
            Self::VisiblePhoto => "visible-photo",
            Self::FullPagePhoto => "full-page-photo",
            Self::VisibleVideo => "visible-video",
            Self::FullPageVideo => "full-page-video",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::VisiblePhoto => "Visible photo",
            Self::FullPagePhoto => "Full-page photo",
            Self::VisibleVideo => "Visible video",
            Self::FullPageVideo => "Full-page video",
        }
    }

    pub fn description(self) -> &'static str {
        match self {
            Self::VisiblePhoto => "Capture the currently visible surface as one image.",
            Self::FullPagePhoto => "Scan a full page and stitch the visible tiles into one image.",
            Self::VisibleVideo => "Record the visible surface until the recording is stopped.",
            Self::FullPageVideo => "Record while scanning down the full page.",
        }
    }

    pub fn surface(self) -> CaptureSurface {
        match self {
            Self::VisiblePhoto | Self::VisibleVideo => CaptureSurface::Visible,
            Self::FullPagePhoto | Self::FullPageVideo => CaptureSurface::FullPage,
        }
    }

    pub fn media(self) -> CaptureMedia {
        match self {
            Self::VisiblePhoto | Self::FullPagePhoto => CaptureMedia::Photo,
            Self::VisibleVideo | Self::FullPageVideo => CaptureMedia::Video,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{CaptureMedia, CaptureMode, CaptureSurface};

    #[test]
    fn every_mode_has_stable_copy_and_classification() {
        assert_eq!(CaptureMode::ALL.len(), 4);
        assert_eq!(CaptureMode::VisiblePhoto.slug(), "visible-photo");
        assert_eq!(CaptureMode::FullPagePhoto.slug(), "full-page-photo");
        assert_eq!(CaptureMode::VisibleVideo.slug(), "visible-video");
        assert_eq!(CaptureMode::FullPageVideo.slug(), "full-page-video");
        assert_eq!(CaptureMode::VisiblePhoto.surface(), CaptureSurface::Visible);
        assert_eq!(
            CaptureMode::FullPageVideo.surface(),
            CaptureSurface::FullPage
        );
        assert_eq!(CaptureMode::VisiblePhoto.media(), CaptureMedia::Photo);
        assert_eq!(CaptureMode::VisibleVideo.media(), CaptureMedia::Video);
    }
}
