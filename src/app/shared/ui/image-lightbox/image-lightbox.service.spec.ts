import { TestBed } from '@angular/core/testing';
import { ImageLightboxService } from './image-lightbox.service';

describe('ImageLightboxService', () => {
  let service: ImageLightboxService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ImageLightboxService],
    });
    service = TestBed.inject(ImageLightboxService);
  });

  it('ignores blank sources', () => {
    service.open('   ');
    expect(service.active()).toBeNull();
  });

  it('opens with defaults and custom label keys', () => {
    service.open('https://example.com/a.jpg', 'Alt', {
      closeLabelKey: 'quiz.play.closePreview',
      dialogLabelKey: 'quiz.play.enlargeImage',
    });
    expect(service.active()).toEqual({
      src: 'https://example.com/a.jpg',
      alt: 'Alt',
      closeLabelKey: 'quiz.play.closePreview',
      dialogLabelKey: 'quiz.play.enlargeImage',
    });

    service.open('https://example.com/b.jpg');
    expect(service.active()?.closeLabelKey).toBe('detail.closePreview');
    expect(service.active()?.dialogLabelKey).toBe('detail.enlargeImage');
  });

  it('clears state on close', () => {
    service.open('https://example.com/a.jpg');
    service.close();
    expect(service.active()).toBeNull();
  });
});
