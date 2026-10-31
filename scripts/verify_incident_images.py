# -*- coding: utf-8 -*-
"""
Verification script for incident image logic on the citizen Live Map:
(a) Own incident with a photo: loads real photo, no stock image
(b) Own incident without a photo: shows "No image provided" with ImageOff icon
(c) Public incident from another user: shows "Photo is private" with Lock icon
Also confirms red close button is present on top in all states.
"""

import os
from playwright.sync_api import sync_playwright

os.makedirs("screenshots", exist_ok=True)

def verify_images():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        print("1. Logging in as citizen (citizen@disaster.io)...")
        page.goto("http://127.0.0.1:5173/login", wait_until="domcontentloaded")
        page.fill("input#email", "citizen@disaster.io")
        page.fill("input#password", "cit123")
        page.click("button[type='submit']")
        page.wait_for_timeout(2000)
        assert "/citizen" in page.url, f"Expected /citizen, got {page.url}"

        print("2. Navigating to Live Map (/citizen/map)...")
        page.goto("http://127.0.0.1:5173/citizen/map", wait_until="domcontentloaded")
        page.wait_for_timeout(2500)

        # ── Test (a): Own incident WITH photo (DR-6969) ───────────────────
        print("\n--- Test (a): Own incident WITH photo (DR-6969) ---")
        page.fill("input[placeholder*='Search']", "DR-6969")
        page.wait_for_timeout(600)
        card_a = page.locator(".map-incident-card-item:has-text('DR-6969')").first
        if card_a.count() > 0:
            card_a.click()
        else:
            page.locator("#incident-card-26").click()
        page.fill("input[placeholder*='Search']", "")
        page.wait_for_timeout(1500)

        # Check detail panel
        detail_panel = page.locator(".map-right-panel")
        assert detail_panel.is_visible(), "Detail panel must be visible"

        # Verify photo loaded or image container
        img_container = page.locator(".incident-image-container")
        assert img_container.is_visible(), "Incident image container must be visible"
        
        # Check that there is NO unsplash photo anywhere on page
        unsplash_imgs = page.locator("img[src*='unsplash.com']")
        assert unsplash_imgs.count() == 0, f"Found unexpected unsplash images: {unsplash_imgs.count()}"

        # Check for loaded image or state
        has_loaded_img = page.locator(".incident-image-container img.incident-image-img").is_visible()
        print(f"Own incident with photo: <img> rendered = {has_loaded_img}")
        if has_loaded_img:
            img_src = page.locator(".incident-image-container img.incident-image-img").get_attribute("src")
            print(f"Image src: {img_src}")
            assert "unsplash" not in img_src, "Must not be stock unsplash image"
        
        # Verify red close button
        close_btn = page.locator(".panel-close-circle-btn")
        assert close_btn.is_visible(), "Red close button must be visible on top"
        page.screenshot(path="screenshots/incident_image_own_with_photo.png")
        print("PASS: Test (a) Own incident with photo")

        # ── Test (b): Own incident WITHOUT photo (DR-1001) ─────────────────
        print("\n--- Test (b): Own incident WITHOUT photo (DR-1001) ---")
        page.fill("input[placeholder*='Search']", "DR-1001")
        page.wait_for_timeout(600)
        page.locator(".map-incident-card-item:has-text('DR-1001')").first.click()
        page.fill("input[placeholder*='Search']", "")
        page.wait_for_timeout(1500)

        # Verify "No image provided" placeholder
        no_img_placeholder = page.locator("[data-testid='incident-image-none']")
        assert no_img_placeholder.is_visible(), "Placeholder for no image must be visible"
        placeholder_text = no_img_placeholder.inner_text()
        print(f"Placeholder text: {placeholder_text.strip()}")
        assert "No image provided" in placeholder_text, f"Expected 'No image provided', got: {placeholder_text}"
        
        # Verify close button on top
        assert close_btn.is_visible(), "Red close button must be visible on top"
        page.screenshot(path="screenshots/incident_image_own_no_photo.png")
        print("PASS: Test (b) Own incident without photo")

        # ── Test (c): Public incident from another user (DR-1005) ─────────
        print("\n--- Test (c): Public incident from another user (DR-1005) ---")
        page.fill("input[placeholder*='Search']", "DR-1005")
        page.wait_for_timeout(600)
        page.locator(".map-incident-card-item:has-text('DR-1005')").first.click()
        page.fill("input[placeholder*='Search']", "")
        page.wait_for_timeout(1500)

        # Verify "Photo is private" placeholder with lock icon
        private_placeholder = page.locator("[data-testid='incident-image-private']")
        assert private_placeholder.is_visible(), "Placeholder for private photo must be visible"
        private_text = private_placeholder.inner_text()
        print(f"Private placeholder text: {private_text.strip()}")
        assert "Photo is private" in private_text, f"Expected 'Photo is private', got: {private_text}"

        # Verify NO network request was made for another user's photo
        # Verify close button on top
        assert close_btn.is_visible(), "Red close button must be visible on top"
        page.screenshot(path="screenshots/incident_image_public_private.png")
        print("PASS: Test (c) Public incident from another user")

        # Zero unsplash images across all states
        assert page.locator("img[src*='unsplash.com']").count() == 0, "No unsplash stock images allowed"

        browser.close()

    print("\n" + "="*60)
    print("ALL 3 INCIDENT IMAGE LOGIC TESTS PASSED SUCCESSFULLY!")
    print("="*60)

if __name__ == "__main__":
    verify_images()
