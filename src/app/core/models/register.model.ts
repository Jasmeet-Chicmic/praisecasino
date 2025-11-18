interface UserData {
  email: string;
  password: string;
  profile_attributes: PROFILE
  country: string;
  city: string;
  address: string;
  gender:string,
  date_of_birth: Date;
  terms_acceptance: boolean;
  age_acceptance: boolean;
  personal_id_number?: string;

  // full_name: string;
  receive_sms_promos: boolean;
}

interface PROFILE {
  currency: string;
  first_name: string;
  last_name: string;
  mobile_phone: string;
  postal_code: string;
}
export class RegisterModel {

  user: UserData;

  constructor(obj) {
    let fullName = obj.name.split(" ");
    this.user = {
      email: obj.email,
      password: obj.password,
      country: obj.country.code,
      profile_attributes: {
        mobile_phone: String(obj.phoneNumber),
        currency: obj.currency || 'EUR',
        postal_code: String(obj.postalCode),
        first_name: fullName[0],
        last_name: fullName[fullName.length - 1],
      },
      // date_of_birth: new Date(`${obj.dob.yy}-${obj.dob.mm}-${obj.dob.dd}`),
      date_of_birth: new Date(obj.dob.yy,obj.dob.mm,obj.dob.dd),
      gender:obj.gender,
      city: obj.city,
      // address: `${obj.houseNumber} ${obj.street} ${obj.province}`,
      address: `${obj.houseNumber} ${obj.street}`,
      terms_acceptance: obj.termsAcceptance,
      age_acceptance: obj.ageTermsAcceptance,
      receive_sms_promos: obj.recieveSmsPromos || false,
      // personal_id_number:obj.pid ||"123456"
    }

  }
}
