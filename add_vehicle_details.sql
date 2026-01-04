-- Add new columns to vehicles table for enhanced details
ALTER TABLE vehicles 
ADD COLUMN IF NOT EXISTS drivetrain text, -- e.g. 4WD, RWD, FWD, AWD
ADD COLUMN IF NOT EXISTS seats integer,
ADD COLUMN IF NOT EXISTS body_type text, -- e.g. Sedan, SUV, Truck
ADD COLUMN IF NOT EXISTS steering_side text, -- e.g. LHD, RHD
ADD COLUMN IF NOT EXISTS features text[] DEFAULT ARRAY[]::text[]; -- e.g. ['Air Conditioning', 'Power Steering']

-- Add comment to document values
COMMENT ON COLUMN vehicles.steering_side IS 'LHD or RHD';
