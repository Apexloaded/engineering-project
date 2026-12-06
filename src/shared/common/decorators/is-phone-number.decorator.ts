import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { parsePhoneNumberWithError, CountryCode } from 'libphonenumber-js';

/**
 * Custom decorator to validate and transform phone numbers using libphonenumber-js.
 * Accepts both E.164 format and local formats, transforms all to E.164 format.
 * Can read countryCode from the same object being validated.
 *
 * Usage without country code:
 * @IsPhoneNumber()
 * phone: string;
 *
 * Usage with country code from object property:
 * @IsPhoneNumber('countryCode')  // Reads from countryCode property
 * phone: string;
 *
 * @param countryCodeProperty Optional property name to read country code from the object
 * @param validationOptions Optional validation options for class-validator.
 * @returns A property decorator function.
 */
export function IsPhoneNumber(
  countryCodeProperty?: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    // Apply transformation first - converts to E.164 format
    Transform(({ value, obj }) => {
      if (!value) return value;

      try {
        // Get country code from the object if property name provided
        const countryCode = countryCodeProperty
          ? obj?.[countryCodeProperty]
          : undefined;
        const phoneNumber = parsePhoneNumberWithError(
          value,
          countryCode as CountryCode,
        );
        // Transform to E.164 format: +234XXXXXXXXXX
        return phoneNumber.format('E.164');
      } catch (err: any) {
        console.warn(
          `Failed to parse phone number: ${value}. Error: ${err.message}`,
        );
        // Return original value if parsing fails - validator will catch it
        return value;
      }
    })(object, propertyName);

    // Then apply validation
    registerDecorator({
      name: 'isPhoneNumber',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: string, args: ValidationArguments) {
          if (!value) return false;

          try {
            // Get country code from the object if property name provided
            const countryCode = countryCodeProperty
              ? (args.object as Record<string, unknown> | undefined)?.[
                  countryCodeProperty
                ]
              : undefined;

            // Accepts both E.164 and local formats
            const phoneNumber = parsePhoneNumberWithError(
              value,
              countryCode as CountryCode,
            );

            return phoneNumber.isValid();
          } catch (err) {
            console.log('ERROR HERE :: ::', err);
            return false;
          }
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid phone number in E.164 format (e.g., +2341234567890) or local format (e.g., 08123456789)`;
        },
      },
    });
  };
}

/**
 * Standalone transformer for phone numbers
 * Converts any format to E.164 format
 *
 * Usage if you only want transformation without validation:
 * @TransformToE164()
 * phone: string;
 */
export function TransformToE164() {
  return Transform(({ value }) => {
    if (!value) return value;

    try {
      const phoneNumber = parsePhoneNumberWithError(value);
      return phoneNumber.format('E.164');
    } catch (err) {
      // If parsing fails, return original value
      // The validator will catch invalid formats if used together
      return value;
    }
  });
}
