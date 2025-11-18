import { Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin } from 'rxjs';
import { CurrentLevel } from '../interfaces';
import { HttpService } from './http.service';
import { APIS } from 'src/app/common/constants';
import { RealTimeService } from './real-time.service';
import { NotificationService } from './notification.service';
import { PayNPlayResolver } from './pay-n-play.resolver';

@Injectable({
    providedIn: 'root'
})
export class SharedService {
    constructor(private httpService: HttpService, private pnpService: PayNPlayResolver, private realTimeService: RealTimeService, private notificationsService: NotificationService) { }
    /** -- Handle current level after login */
    private defaultLevel: CurrentLevel = { id: "level_1", level: 1, progress: 0, points: 0, minPoints: 0, maxPoints: 0 };
    private currentLevel = new BehaviorSubject<CurrentLevel>(this.defaultLevel);
    session = new BehaviorSubject(null);
    defaultLocale = new BehaviorSubject(null);
    htmlContent = new BehaviorSubject(null);
    currentLevel$ = this.currentLevel.asObservable();
    currentIP = new BehaviorSubject(null);
    pnpAlowed = new BehaviorSubject(false);
    snippets = new BehaviorSubject<any>([]);
    isSupportHidden = new BehaviorSubject(false);

    updateCurrentLevel(updatedObj: CurrentLevel) {
        let obj = { ...this.currentLevel.value, ...updatedObj };

        obj.progress = ((obj.points - obj.minPoints) / (obj.maxPoints - obj.minPoints)) * 100;
        this.currentLevel.next(obj);
    }

    hideSupportIcon(status) {
        this.isSupportHidden.next(status);
    }

    getDefaultLevel() {
        this.currentLevel.next(this.defaultLevel);
        this.checkLevelUpdate(this.currentLevel);
    }

    checkLevelUpdate(dataObj: any) {
        if (dataObj && dataObj.id) {
            this.httpService.getData(APIS.GROUPS).subscribe(resp => {
                let level = resp.body.find(obj => obj.id == dataObj.id && obj.conditions.length);
                if (level) {
                    let obj = { id: level.id, level: level.id.substring(6), minPoints: level.conditions[0].persistent_comp_points.min, maxPoints: level.conditions[0].persistent_comp_points.max };
                    this.updateCurrentLevel(obj);
                }
            });
        }
    }

    subscribeRealTimeCompointsChanges() {
        this.realTimeService.subscribe('comps_award#', (resp) => {
            console.log("Real time channel comps_award", resp);
            this.fetchPlayerLevel({ points: resp.data.persistent?.points || 0 });
        });
    }
    subscribeRealTimeGroupChanges() {
        this.realTimeService.subscribe('groups_updates#', (resp) => {
            this.notificationsService.groupChanges("group", resp.data);
        });
    }

    /** -- Handle snippets data */
    // private snippets = new BehaviorSubject<any>([]);
    // snippets$ = this.snippets.asObservable();
    setSnippetsData() {
        this.httpService.getData(APIS.CMS.SNIPPETS).subscribe(resp => {
            this.snippets.next(resp.body);
        });
    };

    /** -- Handle player data */

    fetchCompoints() {
        forkJoin([
            this.httpService.getData(APIS.PLAYER.DATA),
            this.httpService.getData(APIS.PLAYER.COMP_POINTS)
        ]).subscribe(resp => {
            this.checkLevelUpdate(resp[0].body.statuses.find(obj => obj.id.includes('level_')));
            this.updateCurrentLevel({ points: resp[1].body.persistent?.points || 0 });
        })
    }

    fetchPlayerLevel(obj) {
        forkJoin([
            this.httpService.getData(APIS.PLAYER.DATA),
            this.httpService.getData(APIS.PLAYER.COMP_POINTS)
        ]).subscribe(resp => {
            this.checkLevelUpdate(resp[0].body.statuses.find(obj => obj.id.includes('level_')));
            this.updateCurrentLevel({ points: resp[1].body.persistent?.points || 0 });
            this.notificationsService.onStatusChanged('status', this.currentLevel.value);
        })
    }
    /** -- Handle setting data */

    /**Fetch session list */
    fetchCurrentSession() {
        this.httpService.getData(APIS.SESSION_LIST).subscribe((res) => {

            console.log("current session:", res.body)
            console.log("current session1:", res.body.length)
            let currentSession = res.body.find(session => {
                return session.current;
            });
            if (currentSession) {
                // this.sessionTime.next(currentSession.created_at);
                this.session.next(currentSession);
            }
            if (res.body.length > 1) {
                for (var i = 0; i < res.body.length; i++) {
                    if (res.body[i].current != true) {
                        this.closeSession(res.body[i].id)
                    }
                }
            }
        })
    }

    getCurrentIP() {
        this.httpService.getData(APIS.CURRENT_IP).subscribe((res) => {
            this.currentIP.next(res.body);
            this.pnpAlowed.next(this.pnpService.isCountryAllowed(res.body.country_code) ? true : false);
        });
    }

    closeSession(id) {
        // let sessionId = this.session.value.id;
        let sessionId = id;
        this.httpService.deleteData(`${APIS.SESSION_LIST}/${sessionId}`).subscribe((res) => {
        });
    }
    getDefaultLocale() {
        this.httpService.getData(APIS.INFO.LOCALE).subscribe((res) => {
            let defaultLocale = res.body.find(locale => {
                return locale.default;
            });
            if (defaultLocale) {
                this.defaultLocale.next(defaultLocale.code);
            }
        })
    }

    initSubscriptions() {
        this.fetchCurrentSession();
        this.fetchCompoints();
        this.getCurrentIP();
        this.subscribeRealTimeCompointsChanges();
        this.subscribeRealTimeGroupChanges();
        this.setSnippetsData();
        // this.getDefaultLocale();
    }
}