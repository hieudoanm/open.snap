interface HiddenElementRecord {
  element: HTMLElement;
  visibility: string;
  priority: string;
}

export class FixedElementHider {
  private hiddenElements: HiddenElementRecord[] = [];

  hide(viewportWidth: number, viewportHeight: number): number {
    if (this.hiddenElements.length) return this.hiddenElements.length;
    const viewportArea = Math.max(1, viewportWidth * viewportHeight);
    const elements = document.body
      ? Array.from(document.body.querySelectorAll<HTMLElement>("*"))
      : [];

    for (const element of elements) {
      const style = window.getComputedStyle(element);
      if (style.position !== "fixed" && style.position !== "sticky") continue;
      if (style.display === "none" || style.visibility === "hidden") continue;

      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const areaRatio = (rect.width * rect.height) / viewportArea;
      if (areaRatio > 0.85) continue;

      this.hiddenElements.push({
        element,
        visibility: element.style.visibility,
        priority: element.style.getPropertyPriority("visibility"),
      });
      element.style.setProperty("visibility", "hidden", "important");
    }
    return this.hiddenElements.length;
  }

  restore(): void {
    for (const record of this.hiddenElements) {
      if (record.priority) {
        record.element.style.setProperty(
          "visibility",
          record.visibility,
          record.priority,
        );
      } else {
        record.element.style.visibility = record.visibility;
      }
    }
    this.hiddenElements = [];
  }

  get hiddenCount(): number {
    return this.hiddenElements.length;
  }
}
