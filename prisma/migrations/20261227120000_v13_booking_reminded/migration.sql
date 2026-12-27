-- AlterTable
-- Getrennte Markierungen: Ein spaeter zugewiesener Betreiber soll die
-- Erinnerung erhalten, auch wenn der Kunde bereits erinnert wurde.
ALTER TABLE "Booking" ADD COLUMN     "remindedAt" TIMESTAMP(3),
ADD COLUMN     "vendorRemindedAt" TIMESTAMP(3);
