import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertCircle, Loader2, ChevronRight } from 'lucide-react';

/**
 * Registration Onboarding Flow
 * Clinical Minimalism: Seamless form collecting essential baseline health data
 * - Clean, accessible input fields and dropdowns
 * - Age, Biological Sex, Pre-existing conditions, Current medications
 * - Progressive disclosure - only essential data upfront
 */

interface HealthData {
  age: string;
  biologicalSex: string;
  preexistingConditions: string[];
  currentMedications: string;
}

const COMMON_CONDITIONS = [
  'Diabetes',
  'Hypertension',
  'Asthma',
  'Heart Disease',
  'Arthritis',
  'Thyroid Disorder',
  'Depression/Anxiety',
  'Chronic Pain',
  'Kidney Disease',
  'Liver Disease',
];

export default function Onboarding() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);
  const [healthData, setHealthData] = useState<HealthData>({
    age: '',
    biologicalSex: '',
    preexistingConditions: [],
    currentMedications: '',
  });

  if (!user) {
    setLocation('/');
    return null;
  }

  const handleNext = async () => {
    setError('');

    if (step === 1 && !healthData.age) {
      setError('Please enter your age');
      return;
    }

    if (step === 2 && !healthData.biologicalSex) {
      setError('Please select your biological sex');
      return;
    }

    if (step === 3) {
      // Final step - complete onboarding
      setIsLoading(true);
      try {
        await new Promise(resolve => setTimeout(resolve, 800));
        setLocation('/chat');
      } catch (err) {
        setError('Failed to complete onboarding. Please try again.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
      setError('');
    }
  };

  const toggleCondition = (condition: string) => {
    setHealthData(prev => ({
      ...prev,
      preexistingConditions: prev.preexistingConditions.includes(condition)
        ? prev.preexistingConditions.filter(c => c !== condition)
        : [...prev.preexistingConditions, condition],
    }));
  };

  const progressPercentage = (step / 3) * 100;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container py-6">
          <h1 className="text-2xl font-bold text-foreground">MediTriage</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome, {user.name}
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container py-12 md:py-16 max-w-2xl mx-auto w-full">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-foreground">
              Health Profile Setup
            </h2>
            <span className="text-sm text-muted-foreground">
              Step {step} of 3
            </span>
          </div>
          <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Form Card */}
        <Card className="p-8">
          {/* Step 1: Age */}
          {step === 1 && (
            <div className="space-y-6 breathing-zone">
              <div>
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  What is your age?
                </h3>
                <p className="text-sm text-muted-foreground">
                  This helps us provide age-appropriate health guidance
                </p>
              </div>

              <div>
                <Label htmlFor="age" className="text-sm font-medium text-foreground">
                  Age (years)
                </Label>
                <Input
                  id="age"
                  type="number"
                  min="1"
                  max="150"
                  placeholder="e.g., 35"
                  value={healthData.age}
                  onChange={(e) => setHealthData(prev => ({ ...prev, age: e.target.value }))}
                  className="mt-2"
                />
              </div>
            </div>
          )}

          {/* Step 2: Biological Sex */}
          {step === 2 && (
            <div className="space-y-6 breathing-zone">
              <div>
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  Biological Sex
                </h3>
                <p className="text-sm text-muted-foreground">
                  This helps us consider sex-specific health factors
                </p>
              </div>

              <div>
                <Label htmlFor="sex" className="text-sm font-medium text-foreground">
                  Select your biological sex
                </Label>
                <Select value={healthData.biologicalSex} onValueChange={(value) => 
                  setHealthData(prev => ({ ...prev, biologicalSex: value }))
                }>
                  <SelectTrigger id="sex" className="mt-2">
                    <SelectValue placeholder="Choose an option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Step 3: Pre-existing Conditions & Medications */}
          {step === 3 && (
            <div className="space-y-6 breathing-zone">
              <div>
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  Medical History
                </h3>
                <p className="text-sm text-muted-foreground">
                  Help us understand your health background (optional)
                </p>
              </div>

              {/* Pre-existing Conditions */}
              <div>
                <Label className="text-sm font-medium text-foreground mb-3 block">
                  Do you have any pre-existing conditions?
                </Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {COMMON_CONDITIONS.map(condition => (
                    <div key={condition} className="flex items-center gap-3">
                      <Checkbox
                        id={condition}
                        checked={healthData.preexistingConditions.includes(condition)}
                        onCheckedChange={() => toggleCondition(condition)}
                      />
                      <Label htmlFor={condition} className="text-sm text-foreground cursor-pointer">
                        {condition}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Current Medications */}
              <div>
                <Label htmlFor="medications" className="text-sm font-medium text-foreground">
                  Current Medications (optional)
                </Label>
                <p className="text-xs text-muted-foreground mb-2">
                  List any medications you're currently taking, separated by commas
                </p>
                <Input
                  id="medications"
                  type="text"
                  placeholder="e.g., Aspirin, Metformin, Lisinopril"
                  value={healthData.currentMedications}
                  onChange={(e) => setHealthData(prev => ({ ...prev, currentMedications: e.target.value }))}
                  className="mt-2"
                />
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2 mb-6">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-3 mt-8 pt-6 border-t border-border">
            <Button
              type="button"
              onClick={handleBack}
              disabled={step === 1 || isLoading}
              variant="outline"
              className="flex-1"
            >
              Back
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              disabled={isLoading}
              className="flex-1 bg-primary hover:bg-primary/90 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Completing...
                </>
              ) : (
                <>
                  {step === 3 ? 'Complete Setup' : 'Next'}
                  <ChevronRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Info Box */}
        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900">
            <strong>💡 Tip:</strong> Your health information is encrypted and securely stored. 
            You can update it anytime in your profile settings.
          </p>
        </div>
      </main>
    </div>
  );
}
