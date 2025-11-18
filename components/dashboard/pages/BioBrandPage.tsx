import React, { useState, ChangeEvent } from 'react';
import Card from '../../dashboard/ui/Card';
import Input from '../../dashboard/ui/Input';
import Textarea from '../../dashboard/ui/Textarea';
import Button from '../../dashboard/ui/Button';
import Select from '../../dashboard/ui/Select';
import { useAppContext } from '../../../context/AppContext';
import { PostStatus } from '../../../types';

interface GeneratedImage {
  imageURL: string;
  taskUUID: string;
  imageUUID: string;
}

const industries = [
  'E-commerce', 'Food & Beverage', 'Social Media Marketing', 'Fitness & Personal Training',
  'Beauty Services', 'Home Cleaning', 'Handyman Services', 'Web Design', 'Online Tutoring',
  'Photography', 'Pet Services', 'Graphic Design', 'Event Planning', 'Accounting',
  'Real Estate Services', 'Business Coaching', 'Dropshipping', 'Content Creation',
  'Car Detailing', 'Freelance Writing', 'Other'
];
const industryOptions = industries.map(i => ({ label: i, value: i }));

const BioBrandPage: React.FC = () => {
  // Track client mount to avoid hydration errors for blob URLs
  const [isMounted, setIsMounted] = useState(false);
  
  // State for image generation and captions
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrichedDescription, setEnrichedDescription] = useState('');
  const [imageCaptions, setImageCaptions] = useState<string[]>([]);
  
  // App context
  const { brandIdentity, setBrandIdentity, addPost, currentUserId } = useAppContext();

  // Avoid hydration mismatch: initialize select value on client only
  const [selectValue, setSelectValue] = useState<string>('');
  
  React.useEffect(() => { setIsMounted(true); }, []);
  
  React.useEffect(() => {
    const isCustomIndustry = brandIdentity.industry && !industries.slice(0, -1).includes(brandIdentity.industry);
    setSelectValue(isCustomIndustry ? 'Other' : brandIdentity.industry);
  }, [brandIdentity.industry]);

  // Client-side render only
  if (typeof window === 'undefined') {
    return null;
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setBrandIdentity(prev => ({ ...prev, [name]: value }));
  };

  const handleIndustryChange = (value: string) => {
    if (value !== 'Other') {
      setBrandIdentity(prev => ({...prev, industry: value}));
    } else {
      setBrandIdentity(prev => ({...prev, industry: ''}));
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, field: 'logo' | 'images') => {
    if (e.target.files) {
      if (field === 'logo') {
        const file = e.target.files[0];
        if (!file) return;
        setBrandIdentity(prev => ({ 
          ...prev, 
          logo: file,
          logoPreview: URL.createObjectURL(file) 
        }));
      } else {
        const files = Array.from(e.target.files);
        setBrandIdentity(prev => ({
          ...prev,
          images: [...prev.images, ...files],
          imagePreviews: [...prev.imagePreviews, ...files.map(f => URL.createObjectURL(f))]
        }));
      }
    }
  };

  const handleColorChange = (index: number, value: string) => {
    const newColors = [...brandIdentity.colors];
    newColors[index] = value;
    setBrandIdentity(prev => ({...prev, colors: newColors}));
  };

  // Helper function to generate images
  const generateImages = async (prompts: string[]): Promise<GeneratedImage[]> => {
    try {
      // First, get enriched content from Gemini
      const enrichRes = await fetch('/api/gemini-enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: brandIdentity.description?.split('\n')[0] || 'Business',
          businessInfo: JSON.stringify({
            description: brandIdentity.description,
            industry: brandIdentity.industry,
            style: brandIdentity.style,
            tone: brandIdentity.tone,
            values: brandIdentity.values,
            colors: brandIdentity.colors
          })
        })
      });

      if (!enrichRes.ok) {
        throw new Error('Failed to enrich brand info');
      }

      const enrichedData = await enrichRes.json();
      console.log('Enriched data:', enrichedData);

      // Create array of prompts, using the enriched prompt if available
      let enhancedPrompts: string[];
      if (enrichedData.imagePrompt) {
        // If we got a single imagePrompt, use it for all images
        enhancedPrompts = Array(prompts.length).fill(enrichedData.imagePrompt);
      } else {
        // Fall back to original prompts if no enrichment
        enhancedPrompts = prompts;
      }
      console.log('Using prompts:', enhancedPrompts);

      // Use the enhanced prompts to generate images
      const results = await Promise.all(
        enhancedPrompts.map((prompt: string) =>
          fetch('/api/generate-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt,
              width: 768,
              height: 768,
              num_images: 1,
              model: 'civitai:102438@133677'
            })
          }).then(async res => {
            if (!res.ok) {
              const error = await res.text();
              throw new Error(`Image generation failed: ${error}`);
            }
            return res.json();
          })
        )
      );

      return results.filter(result => !result.error) as GeneratedImage[];
    } catch (err) {
      console.error('Image generation error:', err);
      throw err;
    }
  };

  // Helper function to generate captions
  const generateCaptions = async (numPhotos: number): Promise<string[]> => {
  try {
    const res = await fetch('/api/gemini-sentence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessName: brandIdentity.description.split(' ')[0] || 'Business',
        industry: brandIdentity.industry,
        style: brandIdentity.style,
        description: brandIdentity.description,
        values: brandIdentity.values,
        numPhotos
      })
    });

    if (!res.ok) {
      // Try to parse JSON error first
      let errorDetails: any;
      try {
        errorDetails = await res.json();
      } catch {
        errorDetails = await res.text();
      }

      console.error(
        'API Error (frontend):',
        res.status,
        res.statusText,
        errorDetails
      );

      throw new Error(
        `Failed to generate captions: ${res.status} ${res.statusText} - ${JSON.stringify(
          errorDetails
        )}`
      );
    }

    const { captions } = await res.json();
    return captions;
  } catch (error) {
    console.error('Error in generateCaptions (frontend):', error);
    throw error; // bubble the real error up
  }
};


  // Save-only flow: upload assets to Cloudinary and persist brand identity
  const handleSave = async () => {
    try {
      setError(null);
      const signRes = await fetch('/api/cloudinary/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ folder: 'assets', firebaseUid: currentUserId }) }).then(r => r.json());
      let logo_url: string | undefined = brandIdentity.logoPreview || undefined;
      if (brandIdentity.logo) {
        const { uploadSigned } = await import('../../../lib/cloudinary-client');
        const up = await uploadSigned(brandIdentity.logo, signRes);
        logo_url = up.secure_url;
      }
      const image_urls: string[] = [];
      if (brandIdentity.images?.length) {
        const { uploadSigned } = await import('../../../lib/cloudinary-client');
        for (const f of brandIdentity.images) {
          try { const up = await uploadSigned(f, signRes); image_urls.push(up.secure_url); } catch {}
        }
      }
      const payload = {
        firebaseUid: currentUserId,
        description: brandIdentity.description,
        industry: brandIdentity.industry,
        tone: brandIdentity.tone,
        style: brandIdentity.style,
        values: brandIdentity.values,
        website: brandIdentity.website,
        phone: brandIdentity.phone,
        address: brandIdentity.address,
        tagline: brandIdentity.tagline,
        colors: brandIdentity.colors,
        logo_url,
        image_previews: image_urls,
      };
      const res = await fetch('/api/brand/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Save failed');
      alert('Saved');
    } catch (e) {
      console.error(e);
      setError('Failed to save brand');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-100">Bio & Brand Identity</h1>
      <p className="text-lg text-gray-400">This information helps the AI understand your brand's voice, style, and personality.</p>

      <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-6">
        <Card title="Business Details">
          <div className="space-y-6">
            <Textarea label="Business Description / About Us" id="description" name="description" value={brandIdentity.description} onChange={handleChange} placeholder="e.g., A cozy neighborhood cafe specializing in artisanal coffee..." />
            <Input label="Tagline or Slogan" id="tagline" name="tagline" value={brandIdentity.tagline} onChange={handleChange} placeholder="e.g., Your daily dose of happiness." />
            <div>
              {selectValue === '' ? (
                <div className="text-gray-400">Loading industry options...</div>
              ) : (
                <>
                  <Select
                    id="industry"
                    label="Industry / Field"
                    options={industryOptions}
                    value={selectValue}
                    onChange={handleIndustryChange}
                  />
                  {selectValue === 'Other' && (
                    <div className="mt-4">
                      <Input 
                        label="Please specify your industry"
                        id="custom_industry"
                        name="industry"
                        value={brandIdentity.industry}
                        onChange={handleChange}
                        placeholder="e.g. Bespoke Cat Furniture"
                      />
                    </div>
                  )}
                </>
              )}
            </div>
            <Input label="Website Link" id="website" name="website" type="url" value={brandIdentity.website} onChange={handleChange} placeholder="https://example.com" />
            <Input label="Phone Number" id="phone" name="phone" type="tel" value={brandIdentity.phone} onChange={handleChange} placeholder="(123) 456-7890" />
            <Input label="Address" id="address" name="address" type="text" value={brandIdentity.address} onChange={handleChange} placeholder="123 Main St, Anytown, USA" />
          </div>
        </Card>

        <Card title="Brand Identity">
          <div className="space-y-6">
            <Input label="Tone" id="tone" name="tone" value={brandIdentity.tone} onChange={handleChange} placeholder="e.g., Playful, Professional, Witty" />
            <Input label="Style" id="style" name="style" value={brandIdentity.style} onChange={handleChange} placeholder="e.g., Minimalist, Bold, Vintage" />
            <Textarea label="Values" id="values" name="values" value={brandIdentity.values} onChange={handleChange} placeholder="e.g., Sustainability, Community, Innovation" />
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Brand Colors</label>
              <div className="flex items-center gap-4">
                {brandIdentity.colors.map((color, index) => (
                  <input key={index} type="color" value={color} onChange={(e) => handleColorChange(index, e.target.value)} className="w-10 h-10 rounded-md border-gray-600 cursor-pointer bg-gray-700" />
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card title="Brand Assets">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Logo</label>
              <div className="mt-1 flex items-center">
                {/* Only show logo preview after client mount to avoid hydration error */}
                {isMounted && brandIdentity.logoPreview && (
                  <img src={brandIdentity.logoPreview} alt="Logo preview" className="h-16 w-16 rounded-full object-cover mr-4" />
                )}
                <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'logo')} className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-500/10 file:text-primary-300 hover:file:bg-primary-500/20"/>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Business Images</label>
              <input type="file" accept="image/*" multiple onChange={(e) => handleFileChange(e, 'images')} className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-500/10 file:text-primary-300 hover:file:bg-primary-500/20" />
              <div className="mt-4 flex flex-wrap gap-2">
                {isMounted && brandIdentity.imagePreviews.map((src, index) => (
                  <img key={index} src={src} alt={`Preview ${index}`} className="h-20 w-20 rounded-md object-cover" />
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Generated Images Section */}
        {(isGenerating || generatedImages.length > 0 || error) && (
          <Card title="Generated Brand Images">
            <div className="space-y-4">
              {isGenerating && (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
                  <p className="mt-4 text-gray-400">Generating brand images...</p>
                </div>
              )}
              
              {error && (
                <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 text-red-300">
                  {error}
                </div>
              )}
              
              {!isGenerating && generatedImages.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {generatedImages.map((image, index) => (
                    <div key={image.imageUUID} className="relative aspect-square rounded-lg overflow-hidden flex flex-col">
                      <img
                        src={image.imageURL}
                        alt={`Generated brand image ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {/* Display generated caption */}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white p-3">
                        {imageCaptions[index] ? (
                          <p className="text-sm leading-snug">{imageCaptions[index]}</p>
                        ) : (
                          <p className="text-sm text-gray-400 italic">Loading caption...</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}

        <div className="flex justify-end">
          <Button type="submit">Save</Button>
        </div>
      </form>
    </div>
  );
};

export default BioBrandPage;
